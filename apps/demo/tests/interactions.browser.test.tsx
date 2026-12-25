import { expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { createRoot } from 'react-dom/client';
import { useState, type ReactNode } from 'react';
import { runInAction } from 'mobx';
import { defineFabricPlugin } from '@ydesign/core';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { createStore, type StoreType } from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/ui.css';
import { InpaintPanel } from '../src/sections/inpaint-panel';
import { ProjectContext, createProject } from '../src/project';

type Canvas = Parameters<NonNullable<Parameters<typeof defineFabricPlugin>[0]['setupCanvas']>>[0];
type Point = { x: number; y: number };

const IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#00ff00"/></svg>')}`;

function InpaintHost({ store }: { store: StoreType }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}>{open ? '关闭消除笔' : '打开消除笔'}</button>
      <div data-testid="inpaint">{open && <InpaintPanel store={store} />}</div>
    </>
  );
}

async function mount(side: (store: StoreType) => ReactNode = () => null) {
  await page.viewport(1280, 800);
  let canvas: Canvas | undefined;
  const store = createStore({
    key: 'interactions',
    width: 600,
    height: 400,
    plugins: [defineFabricPlugin({ name: 'test-canvas', setupCanvas: value => void (canvas = value) })],
  });
  const host = document.createElement('div');
  host.style.cssText = 'display:flex;width:1200px;height:700px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    root.unmount();
    host.remove();
    await store.editor.destroy();
  });
  root.render(
    <>
      <div style={{ width: 300 }}>{side(store)}</div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
        <Toolbar store={store} />
        <Workspace store={store} />
        <RulerButton store={store} />
      </div>
    </>
  );
  await vi.waitFor(() => expect(canvas).toBeTruthy());
  // 等待画布完成自适应缩放
  await new Promise(resolve => setTimeout(resolve, 300));
  /** 用真实鼠标从页面坐标 from 拖到 to */
  const drag = async (from: Point, to: Point) => {
    const [a, b, c, d, e, f] = canvas!.viewportTransform;
    const at = ({ x, y }: Point) => ({ x: a * x + c * y + e, y: b * x + d * y + f });
    const target = canvas!.upperCanvasEl;
    await userEvent.dragAndDrop(target, target, { sourcePosition: at(from), targetPosition: at(to), steps: 8 } as never);
  };
  return { store, commands: store.editor.commands, canvas: canvas!, drag };
}

it('拖动元素写入新坐标，可一次撤销', async () => {
  const { store, commands, drag } = await mount();
  commands.addRect({ id: 'r', x: 100, y: 100, width: 100, height: 80, fill: '#ff0000' });
  const before = store.toJSON();
  await drag({ x: 150, y: 140 }, { x: 330, y: 250 });
  await vi.waitFor(() => expect(store.activePage.children[0].x).not.toBe(100));
  const { x, y } = store.activePage.children[0];
  // 松手位置可能吸附到页面参考线，允许少量偏差
  expect(Math.abs(x - 280)).toBeLessThan(12);
  expect(Math.abs(y - 210)).toBeLessThan(12);
  expect(store.selectedElements.map(el => el.id)).toEqual(['r']);
  store.undo();
  expect(store.toJSON()).toEqual(before);
});

it('锁定的元素拖不动', async () => {
  const { store, commands, drag } = await mount();
  commands.addRect({ id: 'r', x: 100, y: 100, width: 100, height: 80, fill: '#ff0000' });
  commands.updateElement('r', { locked: true });
  await drag({ x: 150, y: 140 }, { x: 330, y: 250 });
  expect(store.activePage.children[0]).toMatchObject({ x: 100, y: 100 });
});

it('拖出矩形后创建元素并选中，可撤销', async () => {
  const { store, commands, drag } = await mount();
  commands.startDrawing({ type: 'rect' });
  await drag({ x: 80, y: 60 }, { x: 280, y: 210 });
  await vi.waitFor(() => expect(store.activePage.children).toHaveLength(1));
  const [rect] = store.activePage.children;
  expect(rect.x).toBeCloseTo(80, -1);
  expect(rect.width).toBeCloseTo(200, -1);
  expect(rect.height).toBeCloseTo(150, -1);
  expect(store.selectedElements.map(el => el.id)).toEqual([rect.id]);
  store.undo();
  expect(store.activePage.children).toHaveLength(0);
});

it('消除笔调整笔刷和模式时保留已画的笔迹，关闭后不改文档', async () => {
  const { store, commands, drag } = await mount(value => {
    const project = createProject({ store: value });
    runInAction(() => (project.status = 'save'));
    onTestFinished(() => project.dispose());
    value.editor.commands.addImage({ id: 'i', src: IMAGE, x: 100, y: 50, width: 300, height: 300 });
    return (
      <ProjectContext.Provider value={project}>
        <InpaintHost store={value} />
      </ProjectContext.Provider>
    );
  });
  const mask = async () => (await commands.exportInpaint())!.mask;
  const before = store.toJSON();
  await userEvent.click(page.getByRole('button', { name: '打开消除笔' }));
  const modes = page.getByTestId('inpaint').getByRole('button');
  await expect.element(modes.nth(3)).toBeVisible();
  const empty = await mask();
  await drag({ x: 160, y: 200 }, { x: 340, y: 200 });
  await vi.waitFor(async () => expect(await mask()).not.toBe(empty));
  const drawn = await mask();

  await modes.nth(5).click();
  await vi.waitFor(() => expect(document.querySelector('[data-testid=inpaint]')!.textContent).toContain('21px'));
  expect(await mask()).toBe(drawn);
  await modes.nth(1).click();
  expect(await mask()).toBe(drawn);

  await userEvent.click(page.getByRole('button', { name: '关闭消除笔' }));
  expect(await commands.exportInpaint()).toBeNull();
  expect(store.toJSON()).toEqual(before);
});

it('标尺菜单可显示/隐藏标尺，拖出的参考线可清除', async () => {
  window.localStorage.removeItem('ydesign:ruler-enabled');
  const { store, canvas } = await mount();
  const guideCount = () => canvas.getObjects().filter(obj => (obj as { isGuideline?: boolean }).isGuideline).length;
  const openMenu = () => page.getByRole('button', { name: 'Ruler & guides' }).click();

  await vi.waitFor(() => expect(store.editor.getState().session.overlay?.showRuler).toBe(true));

  // 从顶部标尺拖出一条水平参考线
  const target = canvas.upperCanvasEl;
  await userEvent.dragAndDrop(target, target, { sourcePosition: { x: 200, y: 10 }, targetPosition: { x: 200, y: 180 }, steps: 6 } as never);
  await vi.waitFor(() => expect(store.editor.getState().session.overlay?.guides).toHaveLength(1));
  expect(guideCount()).toBe(1);

  // 隐藏标尺后参考线随之隐藏，且从标尺区拖动不会新建参考线
  await openMenu();
  await page.getByRole('menuitemcheckbox', { name: 'Show ruler and guides' }).click();
  await vi.waitFor(() => expect(store.editor.getState().session.overlay?.showRuler).toBe(false));
  expect(canvas.getObjects().filter(obj => (obj as { isGuideline?: boolean }).isGuideline).every(obj => !obj.visible)).toBe(true);
  await userEvent.keyboard('{Escape}');
  await userEvent.dragAndDrop(target, target, { sourcePosition: { x: 260, y: 10 }, targetPosition: { x: 260, y: 220 }, steps: 6 } as never);
  expect(guideCount()).toBe(1);

  // 重新显示并清除参考线
  await openMenu();
  await page.getByRole('menuitemcheckbox', { name: 'Show ruler and guides' }).click();
  await vi.waitFor(() => expect(store.editor.getState().session.overlay?.showRuler).toBe(true));
  expect(canvas.getObjects().filter(obj => (obj as { isGuideline?: boolean }).isGuideline).every(obj => obj.visible)).toBe(true);

  const clear = page.getByRole('menuitem', { name: 'Clear guides' });
  await expect.element(clear).toBeEnabled();
  await clear.click();
  await vi.waitFor(() => expect(store.editor.getState().session.overlay?.guides).toEqual([]));
  expect(guideCount()).toBe(0);
});
