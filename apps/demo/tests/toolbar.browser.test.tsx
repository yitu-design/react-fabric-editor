import { expect, it, onTestFinished, vi } from 'vitest';
import { page } from 'vitest/browser';
import { createRoot } from 'react-dom/client';
import { defineFabricPlugin, type GroupElement, type ImageElement } from '@ydesign/core';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { Toolbar, type ElementToolbarProps } from '@ydesign/react-editor/toolbar';
import { PagesTimeline } from '@ydesign/react-editor/pages-timeline';
import { createStore } from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/ui.css';

type Canvas = Parameters<NonNullable<Parameters<typeof defineFabricPlugin>[0]['setupCanvas']>>[0];

const IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#00ff00"/></svg>')}`;
const button = (name: string) => page.getByRole('button', { name, exact: true });

/** 挂载正式工具栏与工作区，点击真实按钮 */
async function mount() {
  // 默认视口只有 414px，文字工具会正常折叠；这里按桌面宽度测试
  await page.viewport(1280, 800);
  let canvas: Canvas | undefined;
  const store = createStore({
    key: 'toolbar',
    width: 600,
    height: 400,
    plugins: [defineFabricPlugin({ name: 'test-canvas', setupCanvas: value => void (canvas = value) })],
  });
  const host = document.createElement('div');
  host.style.cssText = 'display:flex;flex-direction:column;width:1200px;height:600px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    root.unmount();
    host.remove();
    await store.editor.destroy();
  });
  root.render(
    <>
      <Toolbar store={store} />
      <Workspace store={store} />
    </>
  );
  await vi.waitFor(() => expect(canvas).toBeTruthy());
  return { store, commands: store.editor.commands, canvas: canvas! };
}

/** 进入裁剪并移动裁剪框，等同于用户拖动但尚未确认 */
async function openCrop() {
  const context = await mount();
  const { store, commands, canvas } = context;
  commands.addImage({ id: 'i', src: IMAGE, x: 100, y: 100, width: 100, height: 100 });
  commands.updateElement('i', { crop: { x: 50, y: 50, width: 100, height: 100 } });
  commands.select(['i']);
  await vi.waitFor(() => expect(commands.startImageCrop('i')).toBe(true));
  const image = canvas.getActiveObject() as unknown as { cropX: number; cropY: number; width: number; set(patch: object): void };
  expect(image.cropX).toBe(50);
  const before = store.toJSON();
  image.set({ cropX: 10, width: 60 });
  return { ...context, image, before };
}

it('裁剪点「取消」还原图片，不改文档', async () => {
  const { store, image, before } = await openCrop();
  await button('取消').click();
  await vi.waitFor(() => expect(store.editor.getState().session.overlay?.croppingElementId).toBeFalsy());
  expect(store.toJSON()).toEqual(before);
  expect(image).toMatchObject({ cropX: 50, cropY: 50, width: 100 });
  expect(store.selectedElements.map(el => el.id)).toEqual(['i']);
});

it('裁剪点「完成」写入裁剪框，可撤销', async () => {
  const { store, before } = await openCrop();
  await button('完成').click();
  await vi.waitFor(() => expect((store.activePage.children[0] as ImageElement).crop).toMatchObject({ x: 10, width: 60 }));
  store.undo();
  expect(store.toJSON()).toEqual(before);
});

it('选中由文字组成的组时显示文字工具，并作用于组内文字', async () => {
  const { store, commands } = await mount();
  commands.addText({ id: 'a', text: 'A', x: 20, y: 20 });
  commands.addText({ id: 'b', text: 'B', x: 20, y: 120 });
  commands.select(['a', 'b']);
  commands.groupSelection('g');
  commands.select(['g']);
  await button('Bold').click();
  await vi.waitFor(() =>
    expect((store.activePage.children[0] as GroupElement).children.map(el => el.type === 'text' && el.fontWeight)).toEqual(['bold', 'bold'])
  );
});

it('选中单个文字时直接显示文字工具，不全部折叠', async () => {
  const { store, commands } = await mount();
  commands.addText({ id: 'a', text: 'A', x: 20, y: 20 });
  commands.select(['a']);
  await button('Bold').click();
  await vi.waitFor(() => expect(store.activePage.children[0]).toMatchObject({ fontWeight: 'bold' }));
});

it('toolbars 属性按编辑器实例隔离，不影响其他实例', async () => {
  await page.viewport(1280, 800);
  const storeA = createStore({ key: 'a', width: 400, height: 300 });
  const storeB = createStore({ key: 'b', width: 400, height: 300 });
  const CustomTextToolbar = (_props: ElementToolbarProps) => <button type="button">实例专属文字工具</button>;
  const host = document.createElement('div');
  host.style.cssText = 'display:flex;flex-direction:column;width:1200px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    root.unmount();
    host.remove();
    await storeA.editor.destroy();
    await storeB.editor.destroy();
  });
  root.render(
    <>
      <Toolbar store={storeA} toolbars={{ text: CustomTextToolbar }} />
      <Toolbar store={storeB} />
    </>
  );
  storeA.editor.commands.addText({ id: 'ta', text: 'A', x: 10, y: 10 });
  storeA.editor.commands.select(['ta']);
  storeB.editor.commands.addText({ id: 'tb', text: 'B', x: 10, y: 10 });
  storeB.editor.commands.select(['tb']);
  await expect.element(button('实例专属文字工具')).toBeVisible();
  await expect.element(button('Bold')).toBeVisible();
});

it('图片工具栏开启滤镜写入文档并可撤销', async () => {
  const { store, commands } = await mount();
  commands.addImage({ id: 'img', src: IMAGE, x: 40, y: 40, width: 120, height: 120 });
  commands.select(['img']);
  await button('Effects').click();
  const blur = page.getByRole('switch', { name: 'Blur' });
  await blur.click();
  await vi.waitFor(() =>
    expect((store.activePage.children[0] as ImageElement).filters?.some(f => f.type === 'Blur')).toBe(true)
  );
  store.undo();
  expect((store.activePage.children[0] as ImageElement).filters ?? []).toEqual([]);
});

it('PagesTimeline 支持新增页与切页', async () => {
  await page.viewport(1280, 800);
  const store = createStore({ key: 'pages', width: 400, height: 300 });
  const host = document.createElement('div');
  host.style.cssText = 'display:flex;flex-direction:column;width:1200px;height:600px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    root.unmount();
    host.remove();
    await store.editor.destroy();
  });
  root.render(
    <>
      <Workspace store={store} />
      <PagesTimeline store={store} />
    </>
  );
  const firstId = store.activePageId;
  await page.getByRole('button', { name: /Add page/i }).click();
  await vi.waitFor(() => expect(store.pages).toHaveLength(2));
  expect(store.activePageId).not.toBe(firstId);
});
