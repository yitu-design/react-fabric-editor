import { expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Profiler } from 'react';
import { createRoot } from 'react-dom/client';
import { defineFabricPlugin, type GroupElement, type ImageElement, type LineElement, type RectElement, type ShapeElement } from '@ydesign/core';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { Toolbar, type ElementToolbarProps } from '@ydesign/react-editor/toolbar';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { PagesTimeline } from '@ydesign/react-editor/pages-timeline';
import { EditorThemeScope } from '@ydesign/react-editor/hooks';
import { createStore } from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/ui.css';

type Canvas = Parameters<NonNullable<Parameters<typeof defineFabricPlugin>[0]['setupCanvas']>>[0];

const IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#00ff00"/></svg>')}`;
const button = (name: string) => page.getByRole('button', { name, exact: true });

/** 挂载正式工具栏与工作区，点击真实按钮 */
async function mount(width = 1200) {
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
  host.style.cssText = `display:flex;flex-direction:column;width:${width}px;height:600px`;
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
  return { store, host, commands: store.editor.commands, canvas: canvas! };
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

/** 统计工具栏内被移除的节点。改属性只应更新现有控件，不应拆掉重建 */
function watchRemovals(host: HTMLElement) {
  let removed = 0;
  const observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.removedNodes) if (node instanceof HTMLElement) removed += 1;
  });
  observer.observe(host.querySelector('.design-toolbar')!, { childList: true, subtree: true });
  onTestFinished(() => observer.disconnect());
  return () => removed;
}

it('「更多」里的弹层在连续修改属性时保持打开，控件不重建', async () => {
  const { store, host, commands } = await mount(860);
  commands.addText({ id: 'a', text: 'Hello', x: 20, y: 20, charSpacing: 0 });
  commands.select(['a']);
  const spacing = () => (store.activePage.children[0] as { charSpacing?: number }).charSpacing ?? 0;
  await button('更多工具').click();
  await button('Line height / Letter spacing').click();
  const slider = page.getByRole('slider', { name: 'Letter spacing' });
  await expect.element(slider).toBeVisible();
  const node = slider.element();
  const removed = watchRemovals(host);

  (node as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}{ArrowRight}');
  await vi.waitFor(() => expect(spacing()).toBe(50));
  expect(slider.element()).toBe(node);

  // 真实鼠标拖动滑块
  const track = node.closest('[data-slot="slider"]')!;
  await userEvent.dragAndDrop(node.parentElement!, track, { targetPosition: { x: track.clientWidth - 20, y: 8 } });
  await vi.waitFor(() => expect(spacing()).toBeGreaterThan(1500));
  expect(slider.element()).toBe(node);
  await expect.element(slider).toBeVisible();
  expect(removed()).toBe(0);
});

it('拖动透明度滑杆时元素工具栏不重建', async () => {
  const { store, host, commands } = await mount(860);
  commands.addText({ id: 'a', text: 'Hello', x: 20, y: 20 });
  commands.select(['a']);
  await button('Transparency').click();
  const slider = page.getByRole('slider', { name: 'Transparency' });
  await expect.element(slider).toBeVisible();
  await expect.element(button('更多工具')).toBeVisible();
  const more = button('更多工具').element();
  const removed = watchRemovals(host);
  (slider.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
  await vi.waitFor(() => expect(store.activePage.children[0].opacity).toBeCloseTo(0.95));
  expect(button('更多工具').element()).toBe(more);
  expect(removed()).toBe(0);
});

it('工具随可用宽度折叠和展开，不超出容器', async () => {
  const { store, host, commands } = await mount(1200);
  commands.addText({ id: 'a', text: 'Hello', x: 20, y: 20 });
  commands.select(['a']);
  await expect.element(button('Line height / Letter spacing')).toBeVisible();
  expect(button('更多工具').query()).toBeNull();
  host.style.width = '760px';
  await expect.element(button('更多工具')).toBeVisible();
  const bar = host.querySelector('.design-toolbar')!.getBoundingClientRect();
  for (const name of ['更多工具', 'Undo', 'Remove']) {
    const el = button(name).query();
    if (el) expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(bar.right);
  }
  expect(button('Line height / Letter spacing').query()).toBeNull();
  host.style.width = '1200px';
  await expect.element(button('Line height / Letter spacing')).toBeVisible();
  expect(button('更多工具').query()).toBeNull();
  expect(store.activePage.children).toHaveLength(1);
});

it('修改元素属性不重渲染侧栏', async () => {
  await page.viewport(1280, 800);
  const store = createStore({ key: 'renders', width: 600, height: 400 });
  const host = document.createElement('div');
  host.style.cssText = 'display:flex;width:1200px;height:600px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    root.unmount();
    host.remove();
    await store.editor.destroy();
  });
  let renders = 0;
  root.render(
    <Profiler id="side-panel" onRender={() => void (renders += 1)}>
      <SidePanel store={store} />
    </Profiler>
  );
  const { commands } = store.editor;
  commands.addText({ id: 'a', text: 'Hello', x: 20, y: 20 });
  commands.select(['a']);
  for (const section of ['templates', 'text', 'shapes', 'background']) {
    store.openSidePanel(section);
    await vi.waitFor(() => expect(renders).toBeGreaterThan(0));
    await new Promise(resolve => setTimeout(resolve, 300));
    renders = 0;
    for (let i = 1; i <= 20; i += 1) {
      commands.setSelectionOpacity(1 - i / 100);
      await new Promise(requestAnimationFrame);
    }
    expect(renders, section).toBe(0);
    commands.setSelectionOpacity(1);
  }
});

it('只含图片的组显示图片工具，滤镜作用于组内图片，隐藏裁剪和铺满', async () => {
  const { store, commands, canvas } = await mount();
  for (const [index, id] of ['a', 'b'].entries()) commands.addImage({ id, src: IMAGE, x: 40 + index * 150, y: 40, width: 120, height: 120 });
  commands.select(['a', 'b']);
  commands.groupSelection('g');
  commands.select(['g']);
  await button('Effects').click();
  await page.getByRole('switch', { name: 'Blur' }).click();
  const images = () => (store.activePage.children[0] as GroupElement).children as ImageElement[];
  await vi.waitFor(() => expect(images().map(el => el.filters?.[0]?.type)).toEqual(['Blur', 'Blur']));
  const group = canvas.getObjects().find(obj => obj.type === 'group') as unknown as { getObjects(): Array<{ filters: unknown[] }> };
  await vi.waitFor(() => expect(group.getObjects().map(obj => obj.filters.length)).toEqual([1, 1]));
  await expect.element(page.getByRole('switch', { name: 'Blur' })).toBeChecked();
  expect(button('Crop').query()).toBeNull();
  expect(page.getByRole('button', { name: 'Fit to page' }).query()).toBeNull();
  await userEvent.keyboard('{Escape}');
  await button('Flip').click();
  await page.getByRole('menuitemcheckbox').first().click();
  await vi.waitFor(() => expect(store.activePage.children[0].flipX).toBe(true));
});

it('EditorThemeScope 按实例换肤，弹层跟随所属实例，不改宿主页面', async () => {
  await page.viewport(1280, 800);
  const html = document.documentElement;
  const htmlBefore = html.outerHTML.split('>')[0];
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const stores = [createStore({ key: 'light', width: 400, height: 300 }), createStore({ key: 'dark', width: 400, height: 300 })];
  onTestFinished(async () => {
    html.classList.remove('dark');
    root.unmount();
    host.remove();
    for (const store of stores) await store.editor.destroy();
  });
  root.render(
    <>
      <EditorThemeScope mode="light" preset="blue" style={{ width: 1200 }}><Toolbar store={stores[0]} /></EditorThemeScope>
      <EditorThemeScope mode="dark" preset="red" style={{ width: 1200 }}><Toolbar store={stores[1]} /></EditorThemeScope>
    </>
  );
  for (const [index, store] of stores.entries()) {
    store.editor.commands.addText({ id: 't', text: String(index), x: 10, y: 10 });
    store.editor.commands.select(['t']);
  }
  await expect.element(button('Transparency').nth(1)).toBeVisible();
  const lightness = (el: Element) => {
    const context = document.createElement('canvas').getContext('2d')!;
    context.fillStyle = getComputedStyle(el).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    return context.getImageData(0, 0, 1, 1).data[0];
  };
  const check = async () => {
    const bars = [...host.querySelectorAll('.design-toolbar')];
    expect(lightness(bars[0])).toBeGreaterThan(240);
    expect(lightness(bars[1])).toBeLessThan(40);
    const primary = bars.map(bar => getComputedStyle(bar).getPropertyValue('--primary'));
    expect(primary[0]).not.toBe(primary[1]);
    for (const index of [0, 1]) {
      await button('Transparency').nth(index).click();
      const popup = await vi.waitFor(() => {
        const found = document.querySelector('[data-slot=popover-content]');
        expect(found).toBeTruthy();
        return found!;
      });
      expect(host.contains(popup)).toBe(false);
      if (index) expect(lightness(popup)).toBeLessThan(60);
      else expect(lightness(popup)).toBeGreaterThan(240);
      expect(getComputedStyle(popup).getPropertyValue('--primary')).toBe(primary[index]);
      await userEvent.keyboard('{Escape}');
      await vi.waitFor(() => expect(document.querySelector('[data-slot=popover-content]')).toBeNull());
    }
  };
  await check();
  expect(html.outerHTML.split('>')[0]).toBe(htmlBefore);
  // 宿主页面切到深色后，浅色实例仍保持浅色
  html.classList.add('dark');
  await check();
});

it('完整布局中工具排不下时收进「更多」，不撑宽画布区', async () => {
  await page.viewport(1280, 800);
  const store = createStore({ key: 'layout', width: 600, height: 400 });
  const host = document.createElement('div');
  host.style.cssText = 'width:1280px;height:700px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    root.unmount();
    host.remove();
    await store.editor.destroy();
  });
  // 业务工具加长图片工具栏，与 demo 的「移除背景」「橡皮擦」一致
  const ImageExtraA = () => <button type="button" style={{ width: 90 }}>业务工具 A</button>;
  const ImageExtraB = () => <button type="button" style={{ width: 90 }}>业务工具 B</button>;
  root.render(
    <DesignEditorContainer>
      <SidePanelWrap><SidePanel store={store} /></SidePanelWrap>
      <WorkspaceWrap>
        <Toolbar store={store} downloadButtonEnabled components={{ ImageExtraA, ImageExtraB }} />
        <Workspace store={store} />
      </WorkspaceWrap>
    </DesignEditorContainer>
  );
  const { commands } = store.editor;
  commands.addImage({ id: 'i', src: IMAGE, x: 100, y: 100, width: 100, height: 100 });
  commands.addText({ id: 't', text: 'Hello', x: 20, y: 20 });
  for (const width of [1280, 1130, 1280]) {
    host.style.width = `${width}px`;
    for (const id of ['i', 't']) {
      commands.select([id]);
      await expect.element(button('更多工具')).toBeVisible();
      await new Promise(resolve => setTimeout(resolve, 200));
      const right = host.getBoundingClientRect().right;
      const bar = host.querySelector('.design-toolbar')!;
      expect(bar.getBoundingClientRect().right, `${id}@${width}`).toBeLessThanOrEqual(right + 0.5);
      for (const el of bar.querySelectorAll('button')) expect(el.getBoundingClientRect().right, el.textContent ?? '').toBeLessThanOrEqual(right + 0.5);
    }
  }
});

it('当前工具变宽后重新折叠，不超出可用宽度', async () => {
  const { store, host, commands } = await mount(1010);
  commands.addText({ id: 'a', text: 'Hello', x: 20, y: 20, fontFamily: 'Arial' });
  commands.select(['a']);
  const visibleTools = () => [...host.querySelectorAll<HTMLElement>('.design-toolbar [data-tool]')];
  await vi.waitFor(() => expect(visibleTools().length).toBeGreaterThan(0));
  await new Promise(resolve => setTimeout(resolve, 200));
  const before = visibleTools().find(el => el.dataset.tool === 'TextFontFamily')!;
  commands.setTextStyle({ fontFamily: 'WWWWWWWWWWWWWWW' });
  await new Promise(resolve => setTimeout(resolve, 300));
  expect(visibleTools().find(el => el.dataset.tool === 'TextFontFamily')).toBe(before);
  const more = button('更多工具').query();
  const last = more ?? visibleTools().at(-1)!;
  const rotation = host.querySelector('.design-toolbar input[type=number]:not([data-tool] input)');
  if (rotation) expect(last.getBoundingClientRect().right).toBeLessThanOrEqual(rotation.getBoundingClientRect().left);
  expect(store.activePage.children).toHaveLength(1);
});

/** 形状面板、工具栏和画布 */
async function mountShapes() {
  await page.viewport(1600, 900);
  let canvas: Canvas | undefined;
  const store = createStore({
    key: 'shapes',
    width: 600,
    height: 400,
    plugins: [defineFabricPlugin({ name: 'test-canvas', setupCanvas: value => void (canvas = value) })],
  });
  const host = document.createElement('div');
  host.style.cssText = 'width:1600px;height:800px';
  document.body.append(host);
  const root = createRoot(host);
  onTestFinished(async () => {
    root.unmount();
    host.remove();
    await store.editor.destroy();
  });
  root.render(
    <DesignEditorContainer>
      <SidePanelWrap><SidePanel store={store} defaultSection="shapes" /></SidePanelWrap>
      <WorkspaceWrap>
        <Toolbar store={store} />
        <Workspace store={store} />
      </WorkspaceWrap>
    </DesignEditorContainer>
  );
  await vi.waitFor(() => expect(canvas).toBeTruthy());
  await expect.element(button('Common shapes 1')).toBeVisible();
  const last = <T,>() => store.activePage.children.at(-1) as T;
  return { store, host, last, commands: store.editor.commands };
}

it('形状面板插入可调参数的图形，工具栏可改角数、替换形状', async () => {
  const { store, last, commands } = await mountShapes();
  await button('Rectangles 1').click();
  expect(last<RectElement>()).toMatchObject({ type: 'rect', rx: 80, width: 320 });

  await button('Common shapes 1').click();
  expect(last<ShapeElement>().geometry).toEqual({ kind: 'star', points: 5, innerRatio: 0.45 });
  await button('Shape settings').click();
  const points = page.getByRole('slider', { name: 'Points' });
  await expect.element(points).toBeVisible();
  (points.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  await vi.waitFor(() => expect(last<ShapeElement>().geometry).toMatchObject({ points: 7 }));
  store.undo();
  expect(last<ShapeElement>().geometry).toMatchObject({ points: 5 });
  await userEvent.keyboard('{Escape}');

  // 替换后面板保持打开，可以连续试几种
  await button('Replace shape').click();
  await button('Replace shape 2').click();
  expect(last<ShapeElement>().geometry).toEqual({ kind: 'ellipse' });
  await expect.element(button('Shape settings')).not.toBeInTheDocument();
  await button('Replace shape 4').click();
  expect(last<ShapeElement>().geometry).toEqual({ kind: 'polygon', sides: 3 });
  await userEvent.keyboard('{Escape}');

  // 组内图形同样可用
  commands.addRect({ id: 'r', x: 0, y: 0, width: 20, height: 20 });
  commands.select([last<RectElement>().id, store.activePage.children.at(-2)!.id]);
  commands.groupSelection('g');
  commands.updateShapeGeometry({ sides: 8 });
  expect(last<GroupElement>().children.find(el => el.type === 'shape')).toMatchObject({ geometry: { sides: 8 } });
});

it('线条虚线以线宽为单位，端点可修改和交换', async () => {
  const { last } = await mountShapes();
  await button('Lines 4').click();
  expect(last<LineElement>()).toMatchObject({ type: 'line', strokeDash: [2, 1], endMarker: 'arrow', startMarker: 'none' });
  await button('Stroke Settings').click();
  await expect.element(button('Dashed stroke')).toHaveAttribute('aria-pressed', 'true');
  expect(button('No stroke').query()).toBeNull();
  await userEvent.keyboard('{Escape}');
  await button('Line ends').click();
  await button('Swap ends').click();
  await vi.waitFor(() => expect(last<LineElement>()).toMatchObject({ startMarker: 'arrow', endMarker: 'none' }));
  await page.getByRole('combobox', { name: 'End' }).click();
  await page.getByRole('option', { name: 'Dot' }).click();
  await vi.waitFor(() => expect(last<LineElement>()).toMatchObject({ endMarker: 'circle' }));
});

it('开启拖拽绘制后在画布上画出图形，再次点击可取消', async () => {
  const { store, host, last } = await mountShapes();
  const drawing = () => store.editor.getState().session.overlay?.drawing;
  await page.getByRole('switch', { name: 'Draw on canvas' }).click();
  await button('Common shapes 1').click();
  expect(store.activePage.children).toHaveLength(0);
  await expect.element(button('Common shapes 1')).toHaveAttribute('aria-pressed', 'true');
  await button('Common shapes 1').click();
  expect(drawing()).toBeFalsy();

  await button('Common shapes 1').click();
  const area = host.querySelector<HTMLElement>('[data-yd-canvas]')!;
  await userEvent.dragAndDrop(area, area, { sourcePosition: { x: 400, y: 250 }, targetPosition: { x: 520, y: 340 } });
  await vi.waitFor(() => expect(store.activePage.children).toHaveLength(1));
  const { zoom } = store.editor.getState().session.viewport;
  const shape = last<ShapeElement>();
  expect(shape.geometry.kind).toBe('star');
  expect(Math.abs(shape.width * zoom - 120)).toBeLessThan(3);
  expect(Math.abs(shape.height * zoom - 90)).toBeLessThan(3);
  expect(drawing()).toBeFalsy();
  await expect.element(button('Common shapes 1')).toHaveAttribute('aria-pressed', 'false');
  expect(store.selectedElements).toHaveLength(1);
});
