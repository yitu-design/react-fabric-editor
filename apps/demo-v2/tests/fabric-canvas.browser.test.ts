/**
 * 真实浏览器集成测试：从消费端引入包，挂载真实 Fabric Canvas，并用鼠标事件驱动交互。
 * 核心不变量：文档模型描述的几何，必须与画布上看到的几何一致。
 */
import { FabricRenderer, createCustomPlugin, createDrawPlugin, createInpaintPlugin, createShapeControlsPlugin, createGuidelinesPlugin, createImageCropPlugin, createWorkareaPlugin } from '@ydesign/core';
import { createEventPlugin, createZoomPlugin } from '@ydesign/core/legacy';
import { createEditor, createFabricEffectsPlugin, getElementBounds, getElementCorners, getLineEndpoints, type CreateEditorOptions, type EditorPlugin, type HeadlessEditor } from '@ydesign/core/headless';
import { ActiveSelection, Ellipse, Gradient, Group, Path, Polygon, Rect, Textbox, type FabricObject } from 'fabric';
import { afterEach, describe, expect, it } from 'vitest';

const VIEW_W = 800;
const VIEW_H = 600;
const cleanups: Array<() => void | Promise<void>> = [];

afterEach(async () => {
  for (const fn of cleanups.splice(0).reverse()) await fn();
});

function setup(plugins: EditorPlugin[] = [], options: Partial<CreateEditorOptions> = {}) {
  const container = document.createElement('div');
  Object.assign(container.style, { position: 'fixed', left: '0', top: '0', width: `${VIEW_W}px`, height: `${VIEW_H}px` });
  document.body.appendChild(container);
  const renderer = new FabricRenderer();
  const editor = createEditor({
    width: 720,
    height: 480,
    renderer,
    plugins: [createFabricEffectsPlugin(), ...plugins],
    ...options,
  });
  const unmount = editor.mount(container);
  cleanups.push(async () => {
    unmount();
    await editor.destroy();
    container.remove();
  });
  return { editor, renderer, canvas: renderer.getCanvas()! };
}

const flush = () => new Promise(resolve => setTimeout(resolve, 40));
const elements = (editor: HeadlessEditor) => {
  const s = editor.getState();
  return s.document.pages.find(p => p.id === s.session.activePageId)!.children;
};
const element = (editor: HeadlessEditor, id: string) => elements(editor).find(el => el.id === id)! as any;
const objectOf = (renderer: FabricRenderer, id: string): FabricObject =>
  renderer
    .getCanvas()!
    .getObjects()
    .find(o => (o as any).__ydesignId === id)!;
const orderOf = (renderer: FabricRenderer) =>
  renderer
    .getCanvas()!
    .getObjects()
    .map(o => (o as any).__ydesignId)
    .filter(Boolean);

/** 画布上看到的几何（不含描边），多选时包含选区变换 */
function visual(obj: FabricObject) {
  const m = obj.calcTransformMatrix();
  return {
    cx: m[4],
    cy: m[5],
    width: obj.width * Math.hypot(m[0], m[1]),
    height: obj.height * Math.hypot(m[2], m[3]),
  };
}

function objectCorners(obj: FabricObject) {
  const m = obj.calcTransformMatrix();
  return ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(([x, y]) => ({
    x: m[0] * x * obj.width + m[2] * y * obj.height + m[4],
    y: m[1] * x * obj.width + m[3] * y * obj.height + m[5],
  }));
}

function expectInSync(editor: HeadlessEditor, renderer: FabricRenderer, id: string) {
  const el = element(editor, id);
  const expected = getElementCorners(el);
  const actual = objectCorners(objectOf(renderer, id));
  expected.forEach((p, i) => {
    expect(actual[i].x).toBeCloseTo(p.x, 2);
    expect(actual[i].y).toBeCloseTo(p.y, 2);
  });
}

/** 用真实鼠标事件在场景坐标间拖拽 */
function drag(renderer: FabricRenderer, from: [number, number], to: [number, number], release = true) {
  const canvas = renderer.getCanvas()!;
  const vpt = canvas.viewportTransform;
  const at = ([x, y]: [number, number], buttons: number) => ({
    bubbles: true,
    cancelable: true,
    button: 0,
    buttons,
    clientX: x * vpt[0] + vpt[4],
    clientY: y * vpt[3] + vpt[5],
  });
  canvas.upperCanvasEl.dispatchEvent(new MouseEvent('mousedown', at(from, 1)));
  for (const t of [0.25, 0.5, 0.75, 1]) {
    const p: [number, number] = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
    document.dispatchEvent(new MouseEvent('mousemove', at(p, 1)));
  }
  if (release) document.dispatchEvent(new MouseEvent('mouseup', at(to, 0)));
}

/** 自然尺寸 240 × 160 的真实图片，由浏览器异步解码 */
const IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><rect width="240" height="160" fill="#38bdf8"/></svg>'
)}`;
const load = () => new Promise(resolve => setTimeout(resolve, 200));

const rect = (id: string, x: number, y: number, width = 100, height = 60, extra = {}) => ({
  id,
  x,
  y,
  width,
  height,
  fill: '#2563eb',
  ...extra,
});

describe('真实画布：变换回写', () => {
  it('拖动矩形后文档与画布一致，且只产生一条历史', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    const revision = editor.getState().revision;
    drag(renderer, [150, 130], [210, 170]);
    expect(element(editor, 'r1')).toMatchObject({ x: 160, y: 140, width: 100, height: 60 });
    expect(editor.getState().revision).toBe(revision + 1);
    expectInSync(editor, renderer, 'r1');
  });

  it('拖控制点缩放矩形，松手后尺寸不会被二次放大，重复拖动尺寸稳定', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100, 100, 100));
    editor.select(['r1']);
    drag(renderer, [200, 200], [300, 300]);
    const { width, height } = element(editor, 'r1');
    expect(width).toBeGreaterThan(180);
    expect(width).toBeLessThan(220);
    expectInSync(editor, renderer, 'r1');
    drag(renderer, [150, 150], [170, 170]);
    expect(element(editor, 'r1').width).toBeCloseTo(width, 2);
    expect(element(editor, 'r1').height).toBeCloseTo(height, 2);
    expectInSync(editor, renderer, 'r1');
  });

  it('带描边的图片反复拖动，尺寸不会累积变大', async () => {
    const { editor, renderer } = setup();
    editor.commands.addImage({ id: 'i1', src: IMAGE, x: 100, y: 100, width: 200, height: 134 });
    await load();
    editor.commands.applyImageStroke('i1', '#ef4444', 10);
    drag(renderer, [200, 160], [230, 180]);
    drag(renderer, [230, 180], [260, 200]);
    expect(element(editor, 'i1').x).toBeCloseTo(160, 1);
    expect(element(editor, 'i1').width).toBeCloseTo(200, 2);
    expect(element(editor, 'i1').height).toBeCloseTo(134, 2);
    expectInSync(editor, renderer, 'i1');
  });

  it('无蒙版图片使用 Fabric 原生矩形描边', async () => {
    const { editor, renderer } = setup();
    editor.commands.updatePage({ background: '#ffffff' });
    const CIRCLE = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><circle cx="100" cy="100" r="60" fill="#00ff00"/></svg>')}`;
    editor.commands.addImage({ id: 'i', src: CIRCLE, x: 100, y: 100, width: 200, height: 200 });
    await load();
    editor.commands.applyImageStroke('i', '#ff0000', 10);
    await flush();
    const obj = objectOf(renderer, 'i') as any;
    expect(obj).toMatchObject({ stroke: '#ff0000', strokeWidth: 10, strokeUniform: true });
    const canvas = renderer.getCanvas()!;
    canvas.discardActiveObject();
    canvas.renderAll();
    const ratio = canvas.lowerCanvasEl.width / canvas.getWidth();
    const [a, , , d, e, f] = canvas.viewportTransform;
    const at = (x: number, y: number) => Array.from(canvas.getContext().getImageData(Math.round((x * a + e) * ratio), Math.round((y * d + f) * ratio), 1, 1).data.slice(0, 3));
    expect(at(105, 105)[0]).toBeGreaterThan(200);
    expect(at(200, 96)[0]).toBeGreaterThan(200);
    expect(at(200, 132)).toEqual([255, 255, 255]);
    expect(at(200, 200)).toEqual([0, 255, 0]);
  });

  it('图片描边走 Fabric 原生居中描边并忽略位置设置；矩形仍可设置描边位置', async () => {
    const { editor, renderer } = setup();
    editor.commands.updatePage({ background: '#ffffff' });
    const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#2563eb"/></svg>')}`;
    editor.commands.addImage({ id: 'i', src: PHOTO, x: 100, y: 100, width: 80, height: 80 });
    await load();
    const canvas = renderer.getCanvas()!;
    const sample = (x: number, y: number) => {
      const vpt = canvas.viewportTransform;
      const ratio = canvas.getRetinaScaling();
      const d = canvas.lowerCanvasEl.getContext('2d')!.getImageData(Math.round((x * vpt[0] + vpt[4]) * ratio), Math.round((y * vpt[3] + vpt[5]) * ratio), 1, 1).data;
      return [d[0], d[1], d[2]];
    };

    editor.select(['i']);
    editor.commands.setSelectionStyle({ cornerRadius: 24, stroke: '#ff0000', strokeWidth: 10, strokeAlign: 'inside' });
    canvas.discardActiveObject();
    canvas.renderAll();
    expect(sample(96, 140)[0]).toBeGreaterThan(200);
    expect(sample(104, 140)[0]).toBeGreaterThan(200);
    expect(sample(140, 140)).toEqual([37, 99, 235]);
    expect(sample(196, 140)).toEqual([255, 255, 255]);
    const imageBox = objectOf(renderer, 'i');
    expect(imageBox).toMatchObject({ stroke: '#ff0000', strokeWidth: 10, strokeUniform: true });
    imageBox.setCoords();
    expect(imageBox.getScaledWidth()).toBeCloseTo(80);
    expect(imageBox.getScaledHeight()).toBeCloseTo(80);
    expect(element(editor, 'i')).toMatchObject({ stroke: '#ff0000', strokeWidth: 10 });
    expect(element(editor, 'i')).not.toHaveProperty('rx');
    expect(element(editor, 'i')).not.toHaveProperty('strokeAlign');
    editor.select(['i']);
    editor.commands.setSelectionStyle({ strokeDash: [2, 1] });
    expect(objectOf(renderer, 'i').strokeDashArray).toEqual([20, 10]);

    editor.commands.addRect(rect('r', 240, 100, 80, 80, { fill: '#2563eb' }));
    editor.select(['r']);
    editor.commands.setSelectionStyle({ stroke: '#ff0000', strokeWidth: 10, strokeAlign: 'inside' });
    canvas.discardActiveObject();
    canvas.renderAll();
    expect(sample(236, 140)).toEqual([255, 255, 255]);
    expect(sample(244, 140)[0]).toBeGreaterThan(200);
    editor.select(['r']);
    editor.commands.setSelectionStyle({ strokeAlign: 'outside' });
    canvas.discardActiveObject();
    canvas.renderAll();
    expect(sample(244, 140)).toEqual([37, 99, 235]);
    expect(sample(236, 140)[0]).toBeGreaterThan(200);
    editor.select(['r']);
    editor.commands.setSelectionStyle({ strokeAlign: 'center' });
    canvas.discardActiveObject();
    canvas.renderAll();
    expect(sample(238, 140)[0]).toBeGreaterThan(200);
    expect(sample(242, 140)[0]).toBeGreaterThan(200);
    const rectBox = objectOf(renderer, 'r');
    rectBox.setCoords();
    expect(rectBox.getScaledWidth()).toBeCloseTo(80);
    expect(rectBox.getScaledHeight()).toBeCloseTo(80);
    expect(element(editor, 'r')).toMatchObject({ strokeAlign: 'center' });
  });

  it('文档滤镜会应用到画布，未知类型保留但不绘制', async () => {
    const { editor, renderer } = setup();
    const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#3366ff"/></svg>')}`;
    editor.commands.addImage({ id: 'i', src: PHOTO, x: 40, y: 40, width: 40, height: 40 });
    await load();
    editor.commands.applyImageFilters('i', [{ type: 'Grayscale' }, { type: 'Brightness', brightness: 0.2 }, { type: 'UnknownFx' }]);
    await flush();
    const img = objectOf(renderer, 'i') as any;
    expect(img.filters.map((f: any) => f.type)).toEqual(['Grayscale', 'Brightness']);
    expect(element(editor, 'i').filters).toEqual([{ type: 'Grayscale' }, { type: 'Brightness', brightness: 0.2 }, { type: 'UnknownFx' }]);
  });

  it('多选整体拖动后，每个元素都写回全局坐标', () => {
    const { editor, renderer, canvas } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.commands.addRect(rect('r2', 300, 200));
    editor.select(['r1', 'r2']);
    drag(renderer, [150, 130], [170, 160]);
    expect(element(editor, 'r1')).toMatchObject({ x: 120, y: 130 });
    expect(element(editor, 'r2')).toMatchObject({ x: 320, y: 230 });
    expect(canvas.getActiveObject()).toBeInstanceOf(ActiveSelection);
    expectInSync(editor, renderer, 'r1');
    expectInSync(editor, renderer, 'r2');
  });

  it('缩放组合后，画布与文档一致', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100, 100, 100));
    editor.commands.addRect(rect('r2', 200, 100, 100, 100));
    editor.select(['r1', 'r2']);
    editor.commands.groupSelection('g1');
    drag(renderer, [300, 200], [400, 250]);
    expectInSync(editor, renderer, 'g1');
    const el = element(editor, 'g1');
    expect(el.width * el.scaleX).toBeGreaterThan(280);
  });
});

describe('真实画布：异步图片', () => {
  it('图片加载完成后保持文档图层顺序，并恢复选中', async () => {
    const { editor, renderer, canvas } = setup();
    editor.commands.addImage({ id: 'i1', src: IMAGE, x: 50, y: 50, width: 200, height: 134 });
    editor.commands.addRect(rect('r1', 100, 100));
    editor.select(['i1']);
    await load();
    expect(orderOf(renderer)).toEqual(['i1', 'r1']);
    expect((canvas.getActiveObject() as any)?.__ydesignId).toBe('i1');
  });

  it('加载期间的修改不丢失，加载期间删除不会复活', async () => {
    const { editor, renderer } = setup();
    editor.commands.addImage({ id: 'i1', src: IMAGE, x: 50, y: 50, width: 200, height: 134 });
    editor.commands.addImage({ id: 'i2', src: IMAGE, x: 50, y: 50, width: 200, height: 134 });
    editor.commands.updateElement('i1', { x: 300, opacity: 0.5 });
    editor.commands.removeElement('i2');
    await load();
    expect(orderOf(renderer)).toEqual(['i1']);
    expect(objectOf(renderer, 'i1').opacity).toBe(0.5);
    expectInSync(editor, renderer, 'i1');
  });

  it('图片参与组合后仍然显示', async () => {
    const { editor, renderer } = setup();
    editor.commands.addImage({ id: 'i1', src: IMAGE, x: 50, y: 50, width: 200, height: 134 });
    editor.commands.addRect(rect('r1', 300, 100));
    await load();
    editor.select(['i1', 'r1']);
    editor.commands.groupSelection('g1');
    await load();
    const group = objectOf(renderer, 'g1') as any;
    expect(group.getObjects()).toHaveLength(2);
    expectInSync(editor, renderer, 'g1');
  });
});

describe('真实画布：选区、历史与参考线', () => {
  it('撤销后仍存在的选中元素保持选中框，不存在的从选区移除', () => {
    const { editor, canvas } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.select(['r1']);
    editor.commands.updateElement('r1', { x: 200 });
    editor.commands.undo();
    expect((canvas.getActiveObject() as any)?.__ydesignId).toBe('r1');
    editor.commands.undo();
    expect(editor.getState().session.selectionIds).toEqual([]);
    expect(canvas.getActiveObject()).toBeFalsy();
  });

  it('拖动吸附时画出参考线，松手后清除', async () => {
    const { editor, renderer, canvas } = setup([createGuidelinesPlugin()]);
    editor.commands.addRect(rect('r1', 100, 100));
    editor.commands.addRect(rect('r2', 300, 300));
    const painted = () =>
      canvas.contextTop
        .getImageData(0, 0, canvas.upperCanvasEl.width, canvas.upperCanvasEl.height)
        .data.some(v => v !== 0);
    drag(renderer, [350, 330], [152, 330], false);
    canvas.renderAll();
    expect(painted()).toBe(true);
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: 152, clientY: 330, button: 0 }));
    await flush();
    expect(painted()).toBe(false);
  });

  it.each([
    ['启用参考线插件', () => [createCustomPlugin(), createGuidelinesPlugin()]],
    ['不启用参考线插件', () => [createCustomPlugin()]],
  ])('旋转时只显示一个角度标签，松手后清除（%s）', async (_name, plugins) => {
    const { editor, canvas } = setup(plugins());
    editor.commands.addRect(rect('r1', 300, 250, 160, 100));
    editor.select(['r1']);
    canvas.renderAll();
    /** 顶层画布上已绘制内容的宽度（CSS 像素） */
    const paintedWidth = () => {
      const { width, height } = canvas.upperCanvasEl;
      const { data } = canvas.contextTop.getImageData(0, 0, width, height);
      let min = Infinity;
      let max = -1;
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] === 0) continue;
        const x = ((i - 3) / 4) % width;
        min = Math.min(min, x);
        max = Math.max(max, x);
      }
      return max < 0 ? 0 : ((max - min + 1) * canvas.getWidth()) / width;
    };
    const { x, y } = canvas.getActiveObject()!.oCoords.mtr;
    const fire = (target: EventTarget, type: string, clientX: number, clientY: number, buttons: number) =>
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, buttons, clientX, clientY }));
    fire(canvas.upperCanvasEl, 'mousedown', x, y, 1);
    for (const step of [20, 40, 60, 80, 100]) {
      fire(document, 'mousemove', x + step, y + step / 3, 1);
      canvas.renderAll();
      expect(paintedWidth()).toBeGreaterThan(0);
      expect(paintedWidth()).toBeLessThan(50);
    }
    fire(document, 'mouseup', x + 100, y + 33, 0);
    await flush();
    expect(paintedWidth()).toBe(0);
    expect(element(editor, 'r1').rotation).toBeGreaterThan(20);
  });

  it('工作区自适应后，状态中的 viewport 与画布一致', async () => {
    const { editor, canvas } = setup([createWorkareaPlugin()]);
    await flush();
    const vpt = canvas.viewportTransform;
    expect(vpt[0]).not.toBe(1);
    expect(editor.getState().session.viewport).toEqual({ zoom: vpt[0], x: vpt[4], y: vpt[5] });
  });

  it('元素拖出画板后内容被裁掉，选框和控制点仍可见', async () => {
    const { editor, canvas } = setup([createWorkareaPlugin(), createCustomPlugin()]);
    await flush();
    await expect.poll(() => Boolean(canvas.clipPath)).toBe(true);

    editor.commands.addRect(rect('r1', 80, 120, 100, 60, { fill: '#2563eb' }));
    editor.select(['r1']);
    editor.commands.updateElement('r1', { x: -180, y: 140 });
    canvas.requestRenderAll();
    await flush();

    const sampleScene = (x: number, y: number) => {
      const vpt = canvas.viewportTransform;
      const scaleX = canvas.lowerCanvasEl.width / canvas.getWidth();
      const scaleY = canvas.lowerCanvasEl.height / canvas.getHeight();
      const px = Math.round((x * vpt[0] + vpt[4]) * scaleX);
      const py = Math.round((y * vpt[3] + vpt[5]) * scaleY);
      return [...canvas.getContext().getImageData(px, py, 1, 1).data];
    };
    const controlPainted = (point: { x: number; y: number }) => {
      const scaleX = canvas.lowerCanvasEl.width / canvas.getWidth();
      const scaleY = canvas.lowerCanvasEl.height / canvas.getHeight();
      const cx = Math.round(point.x * scaleX);
      const cy = Math.round(point.y * scaleY);
      const radius = Math.max(4, Math.ceil(6 * scaleX));
      const { data } = canvas.getContext().getImageData(cx - radius, cy - radius, radius * 2 + 1, radius * 2 + 1);
      for (let i = 0; i < data.length; i += 4) {
        // 选框主色 #3782F7，或控制点白底；透明/灰底都不算
        const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
        if (a < 200) continue;
        if (b > 180 && r < 120 && g > 80 && g < 190) return true;
        if (r > 240 && g > 240 && b > 240) return true;
      }
      return false;
    };

    const active = canvas.getActiveObject()!;
    expect(canvas.controlsAboveOverlay).toBe(true);
    expect((active as any).__ydesignId).toBe('r1');
    // 画板外的矩形填充被 clipPath 裁掉
    const outsideFill = sampleScene(-130, 170);
    expect(outsideFill[2] > 180 && outsideFill[0] < 80).toBe(false);
    // 上中、右中控制点都在画板外，必须还能看见
    expect(active.oCoords.mt.x).toBeLessThan(canvas.viewportTransform[4]);
    expect(active.oCoords.mr.x).toBeLessThan(canvas.viewportTransform[4]);
    expect(controlPainted(active.oCoords.mt)).toBe(true);
    expect(controlPainted(active.oCoords.mr)).toBe(true);
  });
});

describe('真实画布：hover 外框高亮', () => {
  const hoverAt = (renderer: FabricRenderer, x: number, y: number) => {
    const canvas = renderer.getCanvas()!;
    const vpt = canvas.viewportTransform;
    canvas.upperCanvasEl.dispatchEvent(
      new MouseEvent('mousemove', {
        bubbles: true,
        cancelable: true,
        clientX: x * vpt[0] + vpt[4],
        clientY: y * vpt[3] + vpt[5],
      }),
    );
    canvas.renderAll();
  };
  const topHasPaint = (canvas: ReturnType<FabricRenderer['getCanvas']>) =>
    canvas!.contextTop.getImageData(0, 0, canvas!.upperCanvasEl.width, canvas!.upperCanvasEl.height).data.some(v => v !== 0);
  /** 外框线宽约 2px，采样点附近有不透明像素即视为描到 */
  const edgePainted = (canvas: NonNullable<ReturnType<FabricRenderer['getCanvas']>>, x: number, y: number) => {
    const ratio = canvas.upperCanvasEl.width / canvas.getWidth();
    const [a, , , d, e, f] = canvas.viewportTransform;
    const cx = Math.round((x * a + e) * ratio);
    const cy = Math.round((y * d + f) * ratio);
    const radius = Math.max(2, Math.ceil(3 * ratio));
    const { data } = canvas.contextTop.getImageData(cx - radius, cy - radius, radius * 2 + 1, radius * 2 + 1);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 0) return [data[i], data[i + 1], data[i + 2], data[i + 3]];
    }
    return [0, 0, 0, 0];
  };

  it('未选中元素 hover 时画出外框，移开后消失；已选中元素不再叠一层', () => {
    const { editor, renderer, canvas } = setup([createCustomPlugin()]);
    editor.commands.addRect(rect('r1', 100, 100, 120, 80));
    canvas.discardActiveObject();
    canvas.renderAll();
    expect(topHasPaint(canvas)).toBe(false);

    hoverAt(renderer, 160, 140);
    expect(topHasPaint(canvas)).toBe(true);
    const edge = edgePainted(canvas, 100, 140);
    expect(edge[3]).toBeGreaterThan(0);
    expect(edge[2]).toBeGreaterThan(edge[0]);

    hoverAt(renderer, 20, 20);
    expect(topHasPaint(canvas)).toBe(false);

    editor.select(['r1']);
    canvas.renderAll();
    hoverAt(renderer, 160, 140);
    const selectedPaint = canvas.contextTop.getImageData(0, 0, canvas.upperCanvasEl.width, canvas.upperCanvasEl.height).data;
    hoverAt(renderer, 160, 140);
    const again = canvas.contextTop.getImageData(0, 0, canvas.upperCanvasEl.width, canvas.upperCanvasEl.height).data;
    expect(again).toEqual(selectedPaint);
  });

  it('蒙版图片 hover 时高亮的是矩形外框，直线也会画出外框', async () => {
    const { editor, renderer, canvas } = setup([createCustomPlugin()]);
    editor.commands.addImage({ id: 'i1', src: IMAGE, x: 80, y: 80, width: 200, height: 134 });
    await load();
    editor.commands.updateElement('i1', { mask: { kind: 'ellipse' } });
    editor.select([]);
    canvas.renderAll();

    hoverAt(renderer, 180, 147);
    // 椭圆蒙版左右两侧被裁掉，外框仍落在图片包围盒的左右边上
    expect(edgePainted(canvas, 80, 147)[3]).toBeGreaterThan(0);
    expect(edgePainted(canvas, 280, 147)[3]).toBeGreaterThan(0);
    hoverAt(renderer, 20, 20);
    expect(topHasPaint(canvas)).toBe(false);

    editor.commands.addLine({ id: 'l1', x: 320, y: 200, width: 120, stroke: '#111827', strokeWidth: 4 });
    editor.select([]);
    canvas.renderAll();
    hoverAt(renderer, 380, 200);
    expect(topHasPaint(canvas)).toBe(true);
  });
});

describe('真实画布：编辑命令', () => {
  const three = (editor: HeadlessEditor) => {
    editor.commands.addRect(rect('r1', 20, 30));
    editor.commands.addRect(rect('r2', 180, 120, 60, 40));
    editor.commands.addRect(rect('r3', 500, 300));
    editor.commands.updateElement('r2', { rotation: 30 });
    editor.select(['r1', 'r2', 'r3']);
  };

  it('多选状态下连续对齐、分布、撤销，画布始终与文档一致且选区不丢', () => {
    const { editor, renderer, canvas } = setup();
    three(editor);
    const steps: Array<[string, string?]> = [
      ['distributeSelection', 'horizontal'],
      ['distributeSelection', 'vertical'],
      ['alignSelection', 'top'],
      ['undo'],
      ['alignSelection', 'middle'],
      ['alignSelection', 'bottom'],
      ['alignSelection', 'right'],
    ];
    for (const [name, arg] of steps) {
      editor.commands[name](arg);
      for (const id of ['r1', 'r2', 'r3']) expectInSync(editor, renderer, id);
      expect(canvas.getActiveObjects()).toHaveLength(3);
    }
  });

  it('旋转并缩放过的组合解组后，子元素画面位置不变', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.commands.addRect(rect('r2', 300, 200));
    editor.select(['r1', 'r2']);
    editor.commands.groupSelection('g1');
    editor.commands.updateElement('g1', { rotation: 40, scaleX: 1.5, scaleY: 1.5, flipX: true });
    const before = (objectOf(renderer, 'g1') as any).getObjects().map(visual);
    editor.commands.ungroupSelection();
    ['r1', 'r2'].forEach((id, i) => {
      const after = visual(objectOf(renderer, id));
      for (const key of ['cx', 'cy', 'width', 'height'] as const) expect(after[key]).toBeCloseTo(before[i][key], 2);
      expectInSync(editor, renderer, id);
    });
  });

  it('非等比缩放的组合里，旋转子元素解组后四个角位置不变', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100, 120, 80));
    editor.commands.addRect(rect('r2', 280, 180, 90, 70));
    editor.commands.updateElement('r1', { rotation: 35 });
    editor.select(['r1', 'r2']);
    editor.commands.groupSelection('g1');
    editor.commands.updateElement('g1', { scaleX: 1.8, scaleY: 0.7, rotation: 20 });
    const child = (objectOf(renderer, 'g1') as Group).getObjects().find(o => (o as any).__ydesignId === 'r1')!;
    const corners = (obj: FabricObject) => {
      const m = obj.calcTransformMatrix();
      return ([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const).map(([x, y]) => ({
        x: m[0] * x * obj.width + m[2] * y * obj.height + m[4],
        y: m[1] * x * obj.width + m[3] * y * obj.height + m[5],
      }));
    };
    const before = corners(child);
    editor.commands.ungroupSelection();
    const after = corners(objectOf(renderer, 'r1'));
    before.forEach((p, i) => {
      expect(after[i].x).toBeCloseTo(p.x, 1);
      expect(after[i].y).toBeCloseTo(p.y, 1);
    });
    expectInSync(editor, renderer, 'r1');
    expect(element(editor, 'r1').skewX).toBeDefined();
    const skewed = element(editor, 'r1');
    drag(renderer, [skewed.x + skewed.width / 2, skewed.y + skewed.height / 2], [skewed.x + skewed.width / 2 + 24, skewed.y + skewed.height / 2 + 16]);
    expect(element(editor, 'r1').skewX).toBeCloseTo(skewed.skewX, 2);
    expectInSync(editor, renderer, 'r1');
  });

  it('图层命令同步到画布层级，画板始终在最底层', async () => {
    const { editor, renderer, canvas } = setup([createWorkareaPlugin()]);
    await flush();
    three(editor);
    editor.select(['r1']);
    editor.commands.arrangeSelection('front');
    expect(orderOf(renderer)).toEqual(['r2', 'r3', 'r1']);
    editor.commands.arrangeSelection('backward');
    expect(orderOf(renderer)).toEqual(['r2', 'r1', 'r3']);
    editor.commands.arrangeSelection('back');
    expect(orderOf(renderer)).toEqual(['r1', 'r2', 'r3']);
    expect((canvas.getObjects()[0] as any).id).toBe('workarea');
  });

  it('锁定元素无法拖动，含锁定元素的多选也不能整体拖动', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.commands.addRect(rect('r2', 300, 200));
    editor.select(['r1']);
    editor.commands.lockSelection();
    drag(renderer, [150, 130], [250, 230]);
    expect(element(editor, 'r1')).toMatchObject({ x: 100, y: 100 });
    editor.select(['r1', 'r2']);
    drag(renderer, [350, 230], [400, 300]);
    expect(element(editor, 'r1')).toMatchObject({ x: 100, y: 100 });
    expect(element(editor, 'r2')).toMatchObject({ x: 300, y: 200 });
  });

  it('翻转元素多选旋转后仍与文档一致，翻转状态不变', () => {
    const { editor, renderer, canvas } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.commands.addRect(rect('r2', 300, 200));
    editor.commands.updateElement('r1', { flipX: true, rotation: 20 });
    editor.select(['r1', 'r2']);
    const active = canvas.getActiveObject()!;
    active.rotate(30);
    canvas.fire('object:modified', { target: active } as any);
    expect(element(editor, 'r1').rotation).toBeCloseTo(50, 2);
    expect(element(editor, 'r1').flipX).toBe(true);
    expect(element(editor, 'r1').width).toBe(100);
    expectInSync(editor, renderer, 'r1');
    expectInSync(editor, renderer, 'r2');
  });
});

describe('真实画布：视口与多页', () => {
  const pageCenter = (editor: HeadlessEditor) => {
    const { zoom, x, y } = editor.getState().session.viewport;
    return [x + 360 * zoom, y + 240 * zoom];
  };

  it('缩放命令以画布中心为锚点，适合屏幕和实际尺寸让页面居中', async () => {
    const { editor, canvas } = setup([createWorkareaPlugin()]);
    await flush();
    editor.commands.zoomToActualSize();
    expect(canvas.getZoom()).toBe(1);
    expect(pageCenter(editor)).toEqual([VIEW_W / 2, VIEW_H / 2]);
    editor.commands.zoomIn();
    expect(canvas.getZoom()).toBeCloseTo(1.2, 6);
    expect(pageCenter(editor)[0]).toBeCloseTo(VIEW_W / 2, 6);
    editor.commands.zoomToFit();
    await flush();
    const vpt = canvas.viewportTransform;
    expect(vpt[0]).toBeCloseTo((800 / 720) * 0.6, 6);
    expect(editor.getState().session.viewport).toEqual({ zoom: vpt[0], x: vpt[4], y: vpt[5] });
  });

  it('缩放后拖动元素，位移按场景坐标写回', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 300, 250));
    editor.commands.setZoom(0.5);
    drag(renderer, [350, 280], [390, 320]);
    expect(element(editor, 'r1').x).toBeCloseTo(340, 1);
    expect(element(editor, 'r1').y).toBeCloseTo(290, 1);
  });

  it('新增、切换、删除页面时，画布只显示当前页', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    const first = editor.getState().session.activePageId;
    editor.commands.addPage({
      id: 'p2',
      name: 'p2',
      width: 720,
      height: 480,
      background: '#ffffff',
      children: [],
    });
    expect(orderOf(renderer)).toEqual(['r1']);
    editor.setActivePage('p2');
    expect(orderOf(renderer)).toEqual([]);
    editor.commands.addRect(rect('r2', 100, 100));
    expect(orderOf(renderer)).toEqual(['r2']);
    editor.commands.removePage('p2');
    expect(editor.getState().session.activePageId).toBe(first);
    expect(orderOf(renderer)).toEqual(['r1']);
  });
});

describe('真实画布：图片裁剪', () => {
  it('裁剪、重置、撤销后画布与文档一致', async () => {
    const { editor, renderer } = setup([createImageCropPlugin()]);
    editor.commands.addImage({ id: 'i1', src: IMAGE, x: 100, y: 100, width: 240, height: 160 });
    await load();
    editor.commands.updateElement('i1', { crop: { x: 20, y: 10, width: 120, height: 80 } });
    expectInSync(editor, renderer, 'i1');
    expect(objectOf(renderer, 'i1')).toMatchObject({ cropX: 20, cropY: 10, width: 120, height: 80 });
    editor.commands.resetImageCrop('i1');
    expect(element(editor, 'i1').crop).toBeUndefined();
    expect(objectOf(renderer, 'i1')).toMatchObject({ cropX: 0, cropY: 0, width: 240, height: 160 });
    expectInSync(editor, renderer, 'i1');
    editor.commands.undo();
    expect(element(editor, 'i1').crop).toMatchObject({ width: 120 });
    expectInSync(editor, renderer, 'i1');
  });

  describe('带蒙版', () => {
    const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#00ff00"/></svg>')}`;
    const GREEN = [0, 255, 0];
    const WHITE = [255, 255, 255];
    /** 场景坐标处的颜色。画布底色不透明，蒙版外露出的是白色背景。未裁剪时先取消选中，避免选框颜色盖住采样点 */
    const colorAt = (renderer: FabricRenderer, x: number, y: number) => {
      const canvas = renderer.getCanvas()!;
      if (!(objectOf(renderer, 'i') as any).__ydesignCropping) canvas.discardActiveObject();
      canvas.renderAll();
      const ratio = canvas.lowerCanvasEl.width / canvas.getWidth();
      const [a, , , d, e, f] = canvas.viewportTransform;
      return [...canvas.getContext().getImageData(Math.round((x * a + e) * ratio), Math.round((y * d + f) * ratio), 1, 1).data.slice(0, 3)];
    };
    const expectColor = (actual: number[], expected: number[]) => actual.forEach((v, i) => expect(Math.abs(v - expected[i])).toBeLessThan(8));
    /** 绿色原图以一半透明度叠在白底上 */
    const expectGhost = (actual: number[]) => expectColor(actual, [128, 255, 128]);
    const open = async (extra: Record<string, unknown> = {}, mask: unknown = { kind: 'ellipse' }) => {
      const ctx = setup([createImageCropPlugin()]);
      ctx.editor.commands.updatePage({ background: '#ffffff' });
      ctx.editor.commands.addImage({ id: 'i', src: PHOTO, x: 100, y: 100, width: 200, height: 200 });
      await load();
      ctx.editor.commands.updateElement('i', { mask, ...extra });
      ctx.editor.select(['i']);
      return ctx;
    };

    it('裁剪时原图完整可见、形状内高亮；拖动边框后形状跟随，完成后与裁剪中一致', async () => {
      const { editor, renderer } = await open();
      expectColor(colorAt(renderer, 110, 110), WHITE);
      expect(editor.commands.startImageCrop('i')).toBe(true);
      expectGhost(colorAt(renderer, 110, 110));
      expectColor(colorAt(renderer, 200, 200), GREEN);

      // 右边框从 300 拖到 200，形状变为 100 × 200 的椭圆
      drag(renderer, [300, 200], [200, 200]);
      expect(objectOf(renderer, 'i').width).toBeCloseTo(100, 0);
      expectColor(colorAt(renderer, 150, 200), GREEN);
      expectGhost(colorAt(renderer, 190, 120));
      expectGhost(colorAt(renderer, 270, 200));

      editor.commands.finishImageCrop();
      expect(element(editor, 'i')).toMatchObject({ width: 100, height: 200, crop: { width: 100, height: 200 }, mask: { kind: 'ellipse' } });
      expectInSync(editor, renderer, 'i');
      expectColor(colorAt(renderer, 150, 200), GREEN);
      expectColor(colorAt(renderer, 190, 120), WHITE);
      expectColor(colorAt(renderer, 270, 200), WHITE);

      editor.commands.undo();
      expectColor(colorAt(renderer, 270, 200), GREEN);
      expectColor(colorAt(renderer, 110, 110), WHITE);
    });

    it('在框内拖动只移动图片，形状位置不变', async () => {
      const { editor, renderer } = await open({ width: 100, height: 100, crop: { x: 50, y: 50, width: 100, height: 100 } });
      editor.commands.startImageCrop('i');
      drag(renderer, [150, 150], [180, 150]);
      expect(objectOf(renderer, 'i')).toMatchObject({ cropX: 20, width: 100 });
      expectColor(colorAt(renderer, 150, 150), GREEN);
      expectGhost(colorAt(renderer, 105, 105));
      editor.commands.finishImageCrop();
      expect(element(editor, 'i')).toMatchObject({ x: 100, y: 100, width: 100, crop: { x: 20, y: 50 } });
      expectColor(colorAt(renderer, 105, 105), WHITE);
    });

    it('没有改动就退出，重复多次后蒙版仍在', async () => {
      const { editor, renderer } = await open();
      for (let i = 0; i < 3; i += 1) {
        editor.commands.startImageCrop('i');
        editor.commands.finishImageCrop();
        expectColor(colorAt(renderer, 110, 110), WHITE);
        expectColor(colorAt(renderer, 200, 200), GREEN);
      }
    });

    it('裁剪中更换或移除蒙版立即生效', async () => {
      const { editor, renderer } = await open();
      editor.commands.startImageCrop('i');
      editor.commands.updateElement('i', { mask: { kind: 'polygon', sides: 4 } });
      // (140, 140) 在圆内、菱形外
      expectGhost(colorAt(renderer, 140, 140));
      editor.commands.setImageMask(null);
      expectColor(colorAt(renderer, 110, 110), GREEN);
      editor.commands.finishImageCrop();
      expectColor(colorAt(renderer, 110, 110), GREEN);
    });

    it.each([
      ['五角星，旋转并翻转', { kind: 'star', points: 5, innerRatio: 0.45 }, { rotation: 30, flipX: true }],
      ['原点不在左上角的路径，非等比缩放', { kind: 'path', viewBox: [100, 100], d: 'M 40 20 L 140 20 L 40 120 Z' }, { width: 300, height: 150, flipY: true }],
    ])('裁剪中的形状与正常显示一致：%s', async (_name, mask, extra) => {
      const { editor, renderer } = await open(extra, mask);
      const points = Array.from({ length: 300 }, (_, i) => [92 + (i % 20) * 16, 62 + Math.floor(i / 20) * 18] as const);
      const shown = () => points.map(([x, y]) => colorAt(renderer, x, y));
      const normal = shown();
      editor.commands.startImageCrop('i');
      const cropping = shown();
      const isGreen = (c: number[]) => c[1] > 240 && c[0] < 20;
      const isWhite = (c: number[]) => c.every(v => v > 240);
      // 排除落在边线附近的采样点
      const solid = points.map((_, i) => i).filter(i => isGreen(normal[i]) || isWhite(normal[i]));
      const wrong = solid.filter(i => isGreen(normal[i]) !== isGreen(cropping[i]));
      expect(normal.filter(isGreen).length).toBeGreaterThan(20);
      expect(wrong.length).toBeLessThanOrEqual(3);
    });

    it('带蒙版的描边沿形状轮廓，不会被裁成矩形', async () => {
      const { editor, renderer } = await open();
      editor.commands.updateElement('i', { stroke: '#ff0000', strokeWidth: 10 });
      // 包围盒上边中点外侧是描边；左上角在椭圆外，矩形描边会在这里留下颜色
      expectColor(colorAt(renderer, 200, 96), [255, 0, 0]);
      expectColor(colorAt(renderer, 110, 100), WHITE);
      expectColor(colorAt(renderer, 200, 200), GREEN);
    });

    it('选圆形时先居中裁成正方形，蒙版才是圆', async () => {
      const { editor, renderer } = setup([createImageCropPlugin()]);
      editor.commands.updatePage({ background: '#ffffff' });
      editor.commands.addImage({ id: 'i', src: IMAGE, x: 100, y: 100, width: 240, height: 160 });
      await load();
      editor.select(['i']);
      expect(editor.commands.cropSelectedImagesToSquare()).toBe(true);
      expect(element(editor, 'i')).toMatchObject({ x: 140, y: 100, width: 160, height: 160, crop: { x: 40, y: 0, width: 160, height: 160 } });
      editor.commands.setImageMask({ kind: 'ellipse' });
      expectInSync(editor, renderer, 'i');
      expectColor(colorAt(renderer, 148, 108), WHITE);
      expectColor(colorAt(renderer, 220, 180), [56, 189, 248]);
      editor.commands.undo();
      editor.commands.undo();
      expect(element(editor, 'i')).toMatchObject({ x: 100, y: 100, width: 240, height: 160 });
      expect(element(editor, 'i').crop).toBeUndefined();
    });
  });
});

describe('真实画布：页面背景', () => {
  /** 读取场景坐标处实际渲染出的像素 */
  const sample = (canvas: any, x: number, y: number) => {
    const vpt = canvas.viewportTransform;
    const scaleX = canvas.lowerCanvasEl.width / canvas.getWidth();
    const scaleY = canvas.lowerCanvasEl.height / canvas.getHeight();
    const px = Math.round((x * vpt[0] + vpt[4]) * scaleX);
    const py = Math.round((y * vpt[3] + vpt[5]) * scaleY);
    return [...canvas.getContext().getImageData(px, py, 1, 1).data];
  };
  const auxOf = (canvas: any, id: string) => canvas.getObjects().find((o: any) => o.id === id);
  const redToBlue = {
    type: 'linear',
    angle: 0,
    stops: [
      { offset: 0, color: '#ff0000' },
      { offset: 1, color: '#0000ff' },
    ],
  } as const;

  it('半透明纯色背景显示棋盘格并叠加底色，改回不透明后移除', () => {
    const { editor, canvas } = setup();
    editor.commands.updatePage({ background: 'rgba(255, 0, 0, 0.5)' });
    canvas.renderAll();
    expect(auxOf(canvas, '__ydesign_checkerboard__')).toBeTruthy();
    expect(auxOf(canvas, '__ydesign_page_background__')).toBeTruthy();
    const grayCell = sample(canvas, 4, 4);
    const whiteCell = sample(canvas, 12, 4);
    expect(grayCell[0]).toBeGreaterThan(180);
    expect(whiteCell[1] - grayCell[1]).toBeGreaterThan(12);

    editor.commands.updatePage({ background: '#ffffff' });
    canvas.renderAll();
    expect(auxOf(canvas, '__ydesign_checkerboard__')).toBeUndefined();
    expect(auxOf(canvas, '__ydesign_page_background__')).toBeUndefined();
    expect(sample(canvas, 4, 4)).toEqual([255, 255, 255, 255]);
  });

  it('线性渐变背景从左到右变色，径向渐变中心更亮', () => {
    const { editor, canvas } = setup();
    editor.commands.updatePage({ background: redToBlue as any });
    canvas.renderAll();
    expect(canvas.backgroundColor).toBe('transparent');
    expect((auxOf(canvas, '__ydesign_page_background__') as any).fill).toBeInstanceOf(Gradient);
    const left = sample(canvas, 30, 240);
    const right = sample(canvas, 690, 240);
    expect(left[0] - left[2]).toBeGreaterThan(100);
    expect(right[2] - right[0]).toBeGreaterThan(100);

    editor.commands.updatePage({
      background: {
        type: 'radial',
        stops: [
          { offset: 0, color: '#ffffff' },
          { offset: 1, color: '#000000' },
        ],
      } as any,
    });
    canvas.renderAll();
    const center = sample(canvas, 360, 240);
    const corner = sample(canvas, 15, 15);
    expect(center[0] + center[1] + center[2]).toBeGreaterThan(corner[0] + corner[1] + corner[2] + 100);
  });

  it('画板模式下渐变写入 workarea，半透明时底纹位于画板之下', async () => {
    const { editor, canvas } = setup([createWorkareaPlugin()]);
    await flush();
    editor.commands.updatePage({
      background: {
        type: 'linear',
        angle: 0,
        stops: [
          { offset: 0, color: 'rgba(255, 0, 0, 0.5)' },
          { offset: 1, color: '#0000ff' },
        ],
      } as any,
    });
    canvas.renderAll();
    const workarea = canvas.getObjects().find((o: any) => o.id === 'workarea') as any;
    expect(workarea.fill).toBeInstanceOf(Gradient);
    const checker = auxOf(canvas, '__ydesign_checkerboard__');
    expect(checker).toBeTruthy();
    expect(canvas.getObjects().indexOf(checker)).toBeLessThan(canvas.getObjects().indexOf(workarea));
    expect(auxOf(canvas, '__ydesign_page_background__')).toBeUndefined();
  });

  it('每页背景独立，切换页面时画布背景随之切换', () => {
    const { editor, canvas } = setup();
    const first = editor.getState().session.activePageId;
    editor.commands.updatePage({ background: redToBlue as any });
    editor.commands.addPage({ id: 'p2', name: 'p2', width: 720, height: 480, background: '#00ff00', children: [] });
    editor.setActivePage('p2');
    canvas.renderAll();
    expect(canvas.backgroundColor).toBe('#00ff00');
    const green = sample(canvas, 360, 240);
    expect(green[1]).toBeGreaterThan(green[0]);
    editor.setActivePage(first);
    expect((auxOf(canvas, '__ydesign_page_background__') as any).fill).toBeInstanceOf(Gradient);
  });

  it('矩形渐变填充按方向渲染', () => {
    const { editor, renderer, canvas } = setup();
    editor.commands.addRect(rect('r1', 100, 100, 200, 100));
    editor.commands.updateElement('r1', { fill: redToBlue as any });
    canvas.renderAll();
    expect(objectOf(renderer, 'r1').fill).toBeInstanceOf(Gradient);
    const left = sample(canvas, 120, 150);
    const right = sample(canvas, 280, 150);
    expect(left[0] - left[2]).toBeGreaterThan(80);
    expect(right[2] - right[0]).toBeGreaterThan(80);
  });
});

describe('真实画布：滚轮缩放与平移', () => {
  const wheel = (canvas: any, init: WheelEventInit) => {
    const e = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 400, clientY: 300, ...init });
    canvas.upperCanvasEl.dispatchEvent(e);
    return e;
  };
  const viewport = (editor: HeadlessEditor) => editor.getState().session.viewport;

  it.each(['metaKey', 'ctrlKey'] as const)('%s + 滚轮缩放，页面能完整显示时保持居中', key => {
    const { editor, canvas } = setup();
    editor.commands.zoomToFit();
    const before = canvas.getZoom();
    const e = wheel(canvas, { deltaY: -100, [key]: true });
    expect(e.defaultPrevented).toBe(true);
    expect(canvas.getZoom()).toBeCloseTo(before * 0.999 ** -100, 6);
    const { zoom, x, y } = viewport(editor);
    expect(x + 360 * zoom).toBeCloseTo(VIEW_W / 2, 6);
    expect(y + 240 * zoom).toBeCloseTo(VIEW_H / 2, 6);
    wheel(canvas, { deltaY: 100, [key]: true });
    expect(canvas.getZoom()).toBeCloseTo(before, 6);
  });

  it('滚轮缩放限制在 10% ~ 300%', () => {
    const { canvas } = setup();
    wheel(canvas, { deltaY: -9999, metaKey: true });
    expect(canvas.getZoom()).toBe(3);
    wheel(canvas, { deltaY: 99999, metaKey: true });
    expect(canvas.getZoom()).toBe(0.1);
  });

  it('页面完整可见时滚轮不平移，也不拦截页面滚动', () => {
    const { editor, canvas } = setup();
    editor.commands.zoomToFit();
    const before = viewport(editor);
    const e = wheel(canvas, { deltaX: 50, deltaY: 50 });
    expect(e.defaultPrevented).toBe(false);
    expect(viewport(editor)).toEqual(before);
  });

  it('页面超出可视区域时滚轮上下左右平移，边缘不越过画布中线', () => {
    const { editor, canvas } = setup();
    editor.commands.setZoom(2);
    const { x, y } = viewport(editor);
    expect(wheel(canvas, { deltaX: 30, deltaY: 40 }).defaultPrevented).toBe(true);
    expect(viewport(editor)).toMatchObject({ x: x - 30, y: y - 40 });
    wheel(canvas, { deltaX: 99999, deltaY: 99999 });
    expect(viewport(editor)).toMatchObject({ x: VIEW_W / 2 - 1440, y: VIEW_H / 2 - 960 });
    // 一个方向到边界后，另一个方向仍可移动
    wheel(canvas, { deltaX: 50, deltaY: -20 });
    expect(viewport(editor)).toMatchObject({ x: VIEW_W / 2 - 1440, y: VIEW_H / 2 - 960 + 20 });
    wheel(canvas, { deltaX: -99999, deltaY: -99999 });
    expect(viewport(editor)).toMatchObject({ x: VIEW_W / 2, y: VIEW_H / 2 });
  });

  it('与旧版 fabric-event / fabric-zoom 插件同时启用时不会重复缩放', async () => {
    const { canvas } = setup([createWorkareaPlugin(), createZoomPlugin(), createEventPlugin()]);
    await flush();
    const before = canvas.getZoom();
    wheel(canvas, { deltaY: -100, metaKey: true });
    expect(canvas.getZoom()).toBeCloseTo(before * 0.999 ** -100, 6);
  });
});

describe('真实画布：快捷键', () => {
  const press = (key: string, init: KeyboardEventInit = {}, target: EventTarget = document.body) => {
    const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(e);
    return e;
  };

  it('方向键移动 2px，Shift 移动 15px，画布同步且连续按键只算一条历史', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.commands.addRect(rect('r2', 300, 200));
    editor.select(['r1', 'r2']);
    press('ArrowRight');
    press('ArrowDown');
    press('ArrowRight', { shiftKey: true });
    press('ArrowUp', { shiftKey: true });
    press('ArrowLeft');
    expect(element(editor, 'r1')).toMatchObject({ x: 115, y: 87 });
    expect(element(editor, 'r2')).toMatchObject({ x: 315, y: 187 });
    expectInSync(editor, renderer, 'r1');
    expectInSync(editor, renderer, 'r2');
    press('z', { metaKey: true });
    expect(element(editor, 'r1')).toMatchObject({ x: 100, y: 100 });
    press('Z', { metaKey: true, shiftKey: true });
    expect(element(editor, 'r1')).toMatchObject({ x: 115, y: 87 });
  });

  it.each(['metaKey', 'ctrlKey'] as const)('%s：全选、组合、解组、复制、撤销', key => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.commands.addRect(rect('r2', 300, 200));
    press('a', { [key]: true });
    expect(editor.getState().session.selectionIds).toEqual(['r1', 'r2']);
    expect(press('g', { [key]: true }).defaultPrevented).toBe(true);
    expect(elements(editor)).toHaveLength(1);
    expect(elements(editor)[0].type).toBe('group');
    press('G', { [key]: true, shiftKey: true });
    expect(orderOf(renderer)).toEqual(['r1', 'r2']);
    press('d', { [key]: true });
    expect(elements(editor)).toHaveLength(4);
    press('z', { [key]: true });
    expect(elements(editor)).toHaveLength(2);
  });

  it('Esc 取消选中，Delete / Backspace 删除；无选中时不拦截按键', () => {
    const { editor, canvas } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.commands.addRect(rect('r2', 300, 200));
    editor.select(['r1']);
    press('Escape');
    expect(canvas.getActiveObject()).toBeFalsy();
    for (const key of ['ArrowDown', 'Backspace', 'Escape']) expect(press(key).defaultPrevented).toBe(false);
    editor.select(['r1']);
    press('Delete');
    editor.select(['r2']);
    press('Backspace');
    expect(elements(editor)).toHaveLength(0);
  });

  it('文字输入框内不响应；滑杆只放行组合键', () => {
    const { editor } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.select(['r1']);
    const input = document.createElement('input');
    document.body.appendChild(input);
    cleanups.push(() => input.remove());
    press('ArrowRight', {}, input);
    press('Backspace', {}, input);
    press('z', { metaKey: true }, input);
    expect(element(editor, 'r1').x).toBe(100);
    input.type = 'range';
    press('ArrowRight', {}, input);
    expect(element(editor, 'r1').x).toBe(100);
    press('z', { metaKey: true }, input);
    expect(elements(editor)).toHaveLength(0);
  });

  it('裁剪图片时不响应快捷键，Esc 只结束裁剪', async () => {
    const { editor } = setup([createImageCropPlugin()]);
    editor.commands.addImage({ id: 'i1', src: IMAGE, x: 100, y: 100, width: 240, height: 160 });
    await load();
    editor.select(['i1']);
    editor.commands.startImageCrop('i1');
    expect(editor.getState().session.overlay?.croppingElementId).toBe('i1');
    press('Backspace');
    press('ArrowRight');
    expect(element(editor, 'i1').x).toBe(100);
    press('Escape');
    expect(editor.getState().session.overlay?.croppingElementId).toBeFalsy();
    expect(editor.getState().session.selectionIds).toEqual(['i1']);
  });
});

describe('真实画布：背景与视口、导出', () => {
  it('修改背景不会重置缩放和位置，修改页面尺寸才重新适配', async () => {
    const { editor, canvas } = setup([createWorkareaPlugin()]);
    await flush();
    editor.commands.setZoom(2);
    editor.commands.panViewport(-30, -40);
    const before = [...canvas.viewportTransform];
    editor.transaction(tx => tx.updatePage(editor.getState().session.activePageId, { background: '#ff000080' }));
    await flush();
    expect([...canvas.viewportTransform]).toEqual(before);
    editor.transaction(tx => tx.updatePage(editor.getState().session.activePageId, { width: 1000 }));
    await flush();
    expect([...canvas.viewportTransform]).not.toEqual(before);
  });

  it('棋盘格显示在画布上，但不会进入导出的图片', async () => {
    const { editor, canvas } = setup();
    editor.transaction(tx => tx.updatePage(editor.getState().session.activePageId, { background: 'rgba(255,0,0,0)' }));
    await flush();
    canvas.renderAll();
    const alphaAt = (el: HTMLCanvasElement) => el.getContext('2d')!.getImageData(20, 20, 1, 1).data[3];
    expect(alphaAt(canvas.lowerCanvasEl)).toBe(255);
    expect(alphaAt(canvas.toCanvasElement())).toBe(0);
  });
});

describe('真实画布：翻转与图形样式', () => {
  /** 左红右蓝 */
  const SPLIT = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="100" height="100" fill="#ff0000"/><rect x="100" width="100" height="100" fill="#0000ff"/></svg>'
  )}`;
  const pixel = (canvas: any, x: number, y: number) => {
    canvas.renderAll();
    const vpt = canvas.viewportTransform;
    const ratio = canvas.getRetinaScaling();
    const d = canvas.lowerCanvasEl
      .getContext('2d')
      .getImageData(Math.round((x * vpt[0] + vpt[4]) * ratio), Math.round((y * vpt[3] + vpt[5]) * ratio), 1, 1).data;
    return [d[0], d[1], d[2]];
  };

  it('图片水平翻转后像素左右互换，位置不变，可撤销', async () => {
    const { editor, renderer, canvas } = setup();
    editor.commands.addImage({ id: 'i1', src: SPLIT, x: 100, y: 100, width: 200, height: 100 });
    await load();
    expect(pixel(canvas, 150, 150)).toEqual([255, 0, 0]);
    editor.select(['i1']);
    editor.commands.flipSelection('horizontal');
    expect(pixel(canvas, 150, 150)).toEqual([0, 0, 255]);
    expect(element(editor, 'i1')).toMatchObject({ x: 100, y: 100, flipX: true });
    editor.commands.flipSelection('vertical');
    expect(element(editor, 'i1')).toMatchObject({ flipX: true, flipY: true });
    // 翻转后继续拖动，翻转状态保持
    drag(renderer, [200, 150], [240, 170]);
    expect(element(editor, 'i1')).toMatchObject({ x: 140, y: 120, flipX: true, flipY: true });
    expectInSync(editor, renderer, 'i1');
    editor.commands.undo();
    editor.commands.undo();
    editor.commands.undo();
    expect(pixel(canvas, 150, 150)).toEqual([255, 0, 0]);
  });

  it('多选翻转以选区中心整体镜像，翻转两次复原；锁定元素不参与', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100, 100, 60, { rotation: 30 }));
    editor.commands.addRect(rect('r2', 300, 200, 80, 80));
    const before = structuredClone(elements(editor));
    editor.select(['r1', 'r2']);
    editor.commands.flipSelection('horizontal');
    expect(element(editor, 'r1')).toMatchObject({ y: 100, rotation: 330, flipX: true });
    expect(element(editor, 'r1').x).toBeGreaterThan(element(editor, 'r2').x);
    expectInSync(editor, renderer, 'r1');
    expectInSync(editor, renderer, 'r2');
    editor.commands.flipSelection('horizontal');
    for (const el of before) {
      const now = element(editor, el.id);
      expect(now.x).toBeCloseTo(el.x, 3);
      expect(now.rotation).toBeCloseTo(el.rotation, 3);
      expect(now.flipX).toBe(false);
    }
    editor.commands.lockSelection();
    const revision = editor.getState().revision;
    editor.commands.flipSelection('vertical');
    expect(editor.getState().revision).toBe(revision);
  });

  it('填充、描边、虚线、投影同步到画布；虚线间隔随描边宽度变化', () => {
    const { editor, renderer, canvas } = setup();
    editor.commands.addRect(rect('r1', 100, 100));
    editor.select(['r1']);
    const obj = objectOf(renderer, 'r1');
    editor.commands.setSelectionStyle({ fill: '#00ff00' });
    expect(pixel(canvas, 150, 130)).toEqual([0, 255, 0]);
    editor.commands.setSelectionStyle({ strokeDash: [2, 1], strokeWidth: 10 });
    expect(obj).toMatchObject({ stroke: '#000000', strokeWidth: 10, strokeDashArray: [20, 10] });
    editor.commands.setSelectionStyle({ strokeWidth: 4 });
    expect(obj.strokeDashArray).toEqual([8, 4]);
    editor.commands.setSelectionStyle({ strokeDash: null });
    expect(obj.strokeDashArray).toBeNull();
    editor.commands.setSelectionStyle({ shadow: { color: '#000000', blur: 0, offsetX: 30, offsetY: 30 } });
    expect(pixel(canvas, 215, 180)).toEqual([0, 0, 0]);
    editor.commands.setSelectionStyle({ shadow: null });
    expect(pixel(canvas, 215, 180)).toEqual([255, 255, 255]);
    expect('shadow' in element(editor, 'r1')).toBe(false);
  });

  it('拖动缩放过程中圆角保持文档数值，松手前后一致', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 100, 100, 100, 100));
    editor.select(['r1']);
    editor.commands.setSelectionStyle({ cornerRadius: 20 });
    const obj = objectOf(renderer, 'r1') as any;
    drag(renderer, [200, 200], [300, 300], false);
    expect(obj.scaleX).toBeGreaterThan(1.5);
    expect(obj.rx * obj.scaleX).toBeCloseTo(20, 4);
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: 300, clientY: 300 }));
    expect(obj).toMatchObject({ scaleX: 1, rx: 20, ry: 20 });
    expect(element(editor, 'r1')).toMatchObject({ rx: 20, ry: 20 });
  });
});

describe('真实画布：统一 shape 模型与 Fabric 原生渲染', () => {
  const ARROW = 'M 0 40 L 120 40 L 120 0 L 200 70 L 120 140 L 120 100 L 0 100 Z';

  it('四类几何分别映射为原生 Ellipse / Polygon / Path，且几何与文档严格同步', () => {
    const { editor, renderer } = setup();
    editor.commands.addShape({ id: 'e1', geometry: { kind: 'ellipse' }, x: 40, y: 40, width: 120, height: 80, fill: '#2563eb' });
    editor.commands.addShape({ id: 'p1', geometry: { kind: 'polygon', sides: 5 }, x: 200, y: 40, width: 100, height: 100, fill: '#10b981' });
    editor.commands.addShape({ id: 's1', geometry: { kind: 'star', points: 5, innerRatio: 0.45 }, x: 340, y: 40, width: 110, height: 110, fill: '#f59e0b' });
    editor.commands.addShape({ id: 'a1', geometry: { kind: 'path', d: ARROW, viewBox: [200, 140] }, x: 40, y: 200, width: 160, height: 112, fill: '#ef4444' });

    expect(objectOf(renderer, 'e1')).toBeInstanceOf(Ellipse);
    expect(objectOf(renderer, 'p1')).toBeInstanceOf(Polygon);
    expect(objectOf(renderer, 's1')).toBeInstanceOf(Polygon);
    expect(objectOf(renderer, 'a1')).toBeInstanceOf(Path);

    for (const id of ['e1', 'p1', 's1', 'a1']) expectInSync(editor, renderer, id);
  });

  it('拖拽缩放 ellipse / polygon / path 后，文档与画布尺寸保持一致', () => {
    const { editor, renderer } = setup();
    editor.commands.addShape({ id: 'e1', geometry: { kind: 'ellipse' }, x: 100, y: 100, width: 100, height: 100, fill: '#2563eb' });
    editor.commands.addShape({ id: 'p1', geometry: { kind: 'polygon', sides: 3 }, x: 250, y: 100, width: 100, height: 100, fill: '#10b981' });
    editor.commands.addShape({ id: 'a1', geometry: { kind: 'path', d: ARROW, viewBox: [200, 140] }, x: 400, y: 100, width: 100, height: 100, fill: '#ef4444' });

    for (const [id, x] of [['e1', 100], ['p1', 250], ['a1', 400]] as const) {
      editor.select([id]);
      drag(renderer, [x + 100, 200], [x + 160, 250]);
      expect(element(editor, id).width).toBeGreaterThan(140);
      expect(element(editor, id).height).toBeGreaterThan(130);
      expectInSync(editor, renderer, id);
    }
  });

  it('replaceShape 切换底层原生类，保持图层顺序与样式，可撤销', () => {
    const { editor, renderer } = setup();
    editor.commands.addRect(rect('r1', 20, 20));
    editor.commands.addShape({ id: 's1', geometry: { kind: 'ellipse' }, x: 100, y: 100, width: 120, height: 120, fill: '#8b5cf6', stroke: '#000', strokeWidth: 4 });
    editor.commands.addRect(rect('r2', 300, 20));

    editor.select(['s1']);
    editor.commands.replaceShape({ kind: 'path', d: ARROW, viewBox: [200, 140] });
    expect(objectOf(renderer, 's1')).toBeInstanceOf(Path);
    expect(orderOf(renderer)).toEqual(['r1', 's1', 'r2']);
    expectInSync(editor, renderer, 's1');

    editor.commands.undo();
    expect(objectOf(renderer, 's1')).toBeInstanceOf(Ellipse);
    expect(orderOf(renderer)).toEqual(['r1', 's1', 'r2']);
  });
});

describe('真实画布：JSON / 图片 / SVG 导出与重新导入', () => {
  it('导出 JSON 后重新导入可完整还原画布；导出 PNG / SVG 不破坏当前视口与选区', async () => {
    const { editor, renderer, canvas } = setup();
    editor.commands.addRect(rect('r1', 40, 50, 120, 80));
    editor.commands.addShape({ id: 's1', geometry: { kind: 'star', points: 5, innerRatio: 0.45 }, x: 220, y: 60, width: 100, height: 100, fill: '#f59e0b' });
    editor.commands.setZoom(2);
    editor.select(['s1']);

    const json = editor.commands.exportJSON();
    const blob = await editor.commands.exportImage({ format: 'png', multiplier: 1 });
    expect(blob.type).toBe('image/png');
    expect(blob.size).toBeGreaterThan(100);
    // 导出后视口和选区保持不变
    expect(canvas.getZoom()).toBe(2);
    expect(editor.getState().session.selectionIds).toEqual(['s1']);

    const svg = await editor.commands.exportSVG();
    expect(svg).toContain('<svg');
    expect(svg).toContain('viewBox="0 0 720 480"');

    // 清空后再导入 JSON，画布完整还原
    editor.commands.selectAll();
    editor.commands.deleteSelection();
    expect(elements(editor)).toHaveLength(0);

    editor.commands.importJSON(json);
    expect(orderOf(renderer)).toEqual(['r1', 's1']);
    expectInSync(editor, renderer, 'r1');
    expectInSync(editor, renderer, 's1');
  });
});

describe('消除笔', () => {
  it('开始、导出遮罩，并把结果写回文档 src', async () => {
    const { editor } = setup([createInpaintPlugin()]);
    const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#22c55e"/></svg>')}`;
    const NEXT = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#ef4444"/></svg>')}`;
    editor.commands.addImage({ id: 'i', src: PHOTO, x: 40, y: 40, width: 80, height: 80 });
    await load();
    editor.select(['i']);
    expect(editor.commands.startInpaint('i')).toBe(true);
    editor.commands.setInpaintMode('rect');
    editor.commands.setInpaintBrush(24);
    const exported = await editor.commands.exportInpaint();
    expect(exported?.mask.startsWith('data:image')).toBe(true);
    expect(exported?.image.startsWith('data:image')).toBe(true);
    expect(editor.commands.applyInpaintResult(NEXT)).toBe(true);
    expect(element(editor, 'i').src).toBe(NEXT);
    editor.commands.undo();
    expect(element(editor, 'i').src).toBe(PHOTO);
  });
});

describe('v2 文档往返与离屏导出', () => {
  const SVG_GREEN = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="#00ff00"/></svg>')}`;

  async function pixels(blob: Blob, points: Array<[number, number]>) {
    const bitmap = await createImageBitmap(blob);
    const el = document.createElement('canvas');
    el.width = bitmap.width;
    el.height = bitmap.height;
    const ctx = el.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    return points.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data));
  }

  it('v2 JSON 往返后，几何与画布保持一致', () => {
    const { editor, renderer } = setup();
    editor.commands.addShape({ id: 's', geometry: { kind: 'star', points: 6, innerRatio: 0.3 }, x: 60, y: 70, width: 120, height: 90, rotation: 25, stroke: '#000', strokeWidth: 6, fill: '#f00' });
    editor.commands.addShape({ id: 'p', geometry: { kind: 'path', d: 'M 0 0 L 100 0 L 50 80 Z', viewBox: [100, 80] }, x: 300, y: 70, width: 200, height: 60, rotation: 40, fill: '#f00' });
    editor.commands.addRect({ ...rect('r', 200, 260, 90, 50), rotation: 70, stroke: '#000', strokeWidth: 12 });
    const json = editor.commands.exportJSON();
    editor.commands.selectAll();
    editor.commands.deleteSelection();
    editor.commands.importJSON(json);
    expect(orderOf(renderer)).toEqual(['s', 'p', 'r']);
    expect((elements(editor)[0] as any).geometry).toEqual({ kind: 'star', points: 6, innerRatio: 0.3 });
    expect((elements(editor)[2] as any).strokeWidth).toBe(12);
    expectInSync(editor, renderer, 's');
    expectInSync(editor, renderer, 'p');
    expectInSync(editor, renderer, 'r');
  });

  it('带蒙版的图片经 v2 JSON 往返后仍裁掉四角', async () => {
    const { editor } = setup();
    editor.commands.updatePage({ background: '#ffffff' });
    const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#00ff00"/></svg>')}`;
    editor.commands.addImage({ id: 'masked', src: PHOTO, x: 40, y: 40, width: 200, height: 200 });
    await load();
    editor.select(['masked']);
    editor.commands.setImageMask({ kind: 'ellipse' });
    const json = editor.commands.exportJSON();
    editor.loadDocument(JSON.parse(json));
    await load();
    expect(await pixels(await editor.commands.exportImage(), [[45, 45], [140, 140]])).toEqual([
      [255, 255, 255, 255],
      [0, 255, 0, 255],
    ]);
  });

  it('导出会等待图片加载；加载失败时中止并说明原因', async () => {
    const { editor } = setup();
    editor.commands.addImage({ id: 'i', src: SVG_GREEN, x: 0, y: 0, width: 50, height: 50 });
    expect(await pixels(await editor.commands.exportImage(), [[20, 20]])).toEqual([[0, 255, 0, 255]]);

    editor.commands.addImage({ id: 'bad', src: 'data:image/png;base64,AAAA', x: 100, y: 0, width: 50, height: 50 });
    await expect(editor.commands.exportImage()).rejects.toThrow('图片加载失败');
    await expect(editor.commands.exportImage({ ignoreMissingImages: true })).resolves.toBeInstanceOf(Blob);
  });

  it('透明页面导出 JPEG 为白底、PNG 保持透明', async () => {
    const { editor } = setup();
    editor.commands.updatePage({ background: 'rgba(255,0,0,0)' });
    expect(await pixels(await editor.commands.exportImage({ format: 'jpeg' }), [[5, 5]])).toEqual([[255, 255, 255, 255]]);
    expect((await pixels(await editor.commands.exportImage(), [[5, 5]]))[0][3]).toBe(0);
  });

  it('可导出非当前页，且不切换页面', async () => {
    const { editor } = setup();
    const first = editor.getState().session.activePageId;
    editor.commands.updatePage({ background: '#ff0000' });
    editor.transaction(tx =>
      tx.addPage({ id: 'second', width: 300, height: 200, background: '#0000ff', children: [] })
    );
    editor.setActivePage('second');
    expect(await pixels(await editor.commands.exportImage({ pageId: first }), [[5, 5]])).toEqual([[255, 0, 0, 255]]);
    expect(await editor.commands.exportSVG({ pageId: first })).toContain('viewBox="0 0 720 480"');
    expect(editor.getState().session.activePageId).toBe('second');
  });

  it('大倍率导出边缘保持清晰，不受对象缓存上限影响', async () => {
    const { editor } = setup();
    editor.commands.addShape({ id: 's', geometry: { kind: 'polygon', sides: 4 }, x: 0, y: 0, width: 480, height: 480, fill: '#000' });
    const bitmap = await createImageBitmap(await editor.commands.exportImage({ multiplier: 10 }));
    expect(bitmap.width).toBe(7200);
    const el = document.createElement('canvas');
    el.width = 4800;
    el.height = 1;
    const ctx = el.getContext('2d')!;
    ctx.drawImage(bitmap, 0, -1500);
    const data = ctx.getImageData(0, 0, 4800, 1).data;
    let soft = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] > 5 && data[i] < 250) soft += 1;
    expect(soft).toBeLessThan(8);
  });

  it('导出时自动将 originalSrc 替换为高清原图，且支持按物理尺寸/DPI 导出与清晰度检查', async () => {
    const { editor } = setup();
    const previewRed = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="#ff0000"/></svg>')}`;
    const originalBlue = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#0000ff"/></svg>')}`;
    editor.commands.addImage({ id: 'hi', src: previewRed, originalSrc: originalBlue, x: 0, y: 0, width: 200, height: 200 });
    await load();

    // 导出前原图尚未加载，不能用预览图判断清晰度
    expect(editor.commands.inspectExport()).toMatchObject({ lowResolutionImages: [], unverifiedImages: ['hi'] });

    // 2.54 × 2.54 cm @ 300 DPI -> 300 × 300 px 范围内等比缩放（页面 720 × 480）
    const blob = await editor.commands.exportImage({ size: { width: 2.54, height: 2.54, unit: 'cm', dpi: 300 } });
    const bitmap = await createImageBitmap(blob);
    expect([bitmap.width, bitmap.height]).toEqual([300, 200]);
    // PNG 的 pHYs：300 DPI = 11811 像素/米
    const head = new DataView(await blob.slice(33, 54).arrayBuffer());
    expect([head.getUint32(4), head.getUint32(8), head.getUint32(12), head.getUint8(16)]).toEqual([0x70485973, 11811, 11811, 1]);
    const jpeg = await editor.commands.exportImage({ format: 'jpeg', multiplier: 1, dpi: 150 });
    const jfif = new DataView(await jpeg.slice(0, 20).arrayBuffer());
    expect([jfif.getUint8(13), jfif.getUint16(14), jfif.getUint16(16)]).toEqual([1, 150, 150]);
    await expect(createImageBitmap(jpeg)).resolves.toMatchObject({ width: 720, height: 480 });
    // 导出的是蓝色原图，而不是红色预览图
    const [px] = await pixels(blob, [[20, 20]]);
    expect(px).toEqual([0, 0, 255, 255]);

    // 低分辨率检测：originalBlue 200px 放到目标 ~500px @ 150 DPI 会触发提示
    const report = editor.commands.inspectExport({ multiplier: 2.5, dpi: 150 });
    expect(report.lowResolutionImages.length).toBe(1);
    expect(report.lowResolutionImages[0].id).toBe('hi');
  });

  it('图片蒙版：圆形蒙版裁掉四角保留中心，移除后恢复，SVG 导出包含 clipPath', async () => {
    const { editor } = setup();
    editor.commands.updatePage({ background: 'rgba(0,0,0,0)' });
    editor.commands.addImage({ id: 'masked', src: SVG_GREEN, x: 0, y: 0, width: 200, height: 200 });
    editor.select(['masked']);
    await load();

    editor.commands.setImageMask({ kind: 'ellipse' });
    // 四个角落（距离圆心 > 100）应为透明，中心 (100, 100) 为绿色
    const [corner, center] = await pixels(await editor.commands.exportImage(), [
      [5, 5],
      [100, 100],
    ]);
    expect(corner[3]).toBe(0);
    expect(center).toEqual([0, 255, 0, 255]);

    const svg: string = await editor.commands.exportSVG();
    expect(svg).toContain('clipPath');

    editor.commands.updateElement('masked', { x: 40, y: 40, stroke: '#ff0000', strokeWidth: 10 });
    const stroked: string = await editor.commands.exportSVG();
    expect(stroked).toContain('clipPath');
    expect(stroked).toMatch(/<path d="M /);
    expect(stroked).toMatch(/stroke: rgb\(255,\s*0,\s*0\)/);
    expect(stroked).toMatch(/stroke-width: 10/);
    const [pngEdge, pngCorner] = await pixels(await editor.commands.exportImage(), [
      [140, 36],
      [45, 45],
    ]);
    expect(pngEdge.slice(0, 3)).toEqual([255, 0, 0]);
    expect(pngCorner[3]).toBe(0);

    // 移除蒙版后，角落恢复不透明绿色
    editor.commands.setImageMask(null);
    const [restored] = await pixels(await editor.commands.exportImage(), [[140, 140]]);
    expect(restored).toEqual([0, 255, 0, 255]);
  });
});

describe('真实画布：直线、参数控制点与拖拽绘制', () => {
  const near = (actual: { x: number; y: number }, x: number, y: number, tolerance = 1.5) => {
    expect(Math.abs(actual.x - x), `x 期望 ${x} 实际 ${actual.x}`).toBeLessThan(tolerance);
    expect(Math.abs(actual.y - y), `y 期望 ${y} 实际 ${actual.y}`).toBeLessThan(tolerance);
  };
  const press = (type: string, target: EventTarget, [x, y]: [number, number], extra: MouseEventInit = {}) =>
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, buttons: type === 'mouseup' ? 0 : 1, clientX: x, clientY: y, ...extra }));
  const dragWith = (renderer: FabricRenderer, from: [number, number], to: [number, number], extra: MouseEventInit) => {
    press('mousedown', renderer.getCanvas()!.upperCanvasEl, from, extra);
    press('mousemove', document, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], extra);
    press('mousemove', document, to, extra);
    press('mouseup', document, to, extra);
  };

  it.each([false, true])('拖动直线一端时另一端不动，只产生一条历史（水平翻转：%s）', flipX => {
    const { editor, renderer } = setup();
    editor.commands.addLine({ id: 'l', start: { x: 100, y: 100 }, end: { x: 300, y: 160 }, flipX });
    editor.select(['l']);
    const revision = editor.getState().revision;
    drag(renderer, [300, 160], [250, 320]);
    const { start, end } = getLineEndpoints(element(editor, 'l'));
    near(start, 100, 100);
    near(end, 250, 320);
    expect(element(editor, 'l').height).toBe(0);
    expect(editor.getState().revision).toBe(revision + 1);
    editor.commands.undo();
    near(getLineEndpoints(element(editor, 'l')).end, 300, 160);
    const obj = objectOf(renderer, 'l');
    expect(obj.width).toBeCloseTo(element(editor, 'l').width, 2);
    expect(obj.angle).toBeCloseTo(element(editor, 'l').rotation, 2);
  });

  it('整体拖动直线、与其他元素多选缩放后两端位置正确；Shift 拖端点吸附 45°', () => {
    const { editor, renderer } = setup();
    editor.commands.addLine({ id: 'l', start: { x: 100, y: 100 }, end: { x: 200, y: 200 }, strokeWidth: 4 });
    drag(renderer, [150, 150], [180, 170]);
    near(getLineEndpoints(element(editor, 'l')).start, 130, 120);
    near(getLineEndpoints(element(editor, 'l')).end, 230, 220);

    dragWith(renderer, [230, 220], [330, 130], { shiftKey: true });
    const snapped = element(editor, 'l');
    expect(snapped.rotation % 45).toBeCloseTo(0, 3);

    editor.commands.updateElement('l', { rotation: 0 });
    editor.commands.addRect(rect('r', 400, 300, 100, 60));
    editor.select(['l', 'r']);
    const active = renderer.getCanvas()!.getActiveObject()!;
    active.set({ scaleX: 2, scaleY: 2 });
    active.setCoords();
    const before = snapped.width;
    renderer.getCanvas()!.fire('object:modified', { target: active } as any);
    expect(element(editor, 'l').width).toBeCloseTo(before * 2, 0);
    expect(element(editor, 'l')).toMatchObject({ height: 0, strokeWidth: 4, scaleX: 1 });
  });

  it('箭头在位图与 SVG 中都可见，箭尖落在端点上', async () => {
    const { editor } = setup();
    editor.commands.addLine({ id: 'l', start: { x: 100, y: 100 }, end: { x: 300, y: 100 }, stroke: '#ff0000', strokeWidth: 10, endMarker: 'triangle' });
    const bitmap = await createImageBitmap(await editor.commands.exportImage());
    const el = document.createElement('canvas');
    el.width = bitmap.width;
    el.height = bitmap.height;
    const ctx = el.getContext('2d')!;
    ctx.drawImage(bitmap, 0, 0);
    const red = (x: number, y: number) => ctx.getImageData(x, y, 1, 1).data[1] < 60;
    expect([red(150, 100), red(294, 100), red(270, 112), red(304, 100), red(150, 112)]).toEqual([true, true, true, false, false]);

    const svg = await editor.commands.exportSVG();
    const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(parsed.querySelector('parsererror')).toBeNull();
    const image = new Image();
    image.src = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    await image.decode();
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.drawImage(image, 0, 0);
    expect([red(150, 100), red(294, 100), red(270, 112), red(304, 100), red(150, 112)]).toEqual([true, true, true, false, false]);
  });

  it('拖动圆角控制点改变圆角，不影响几何，且只产生一条历史', () => {
    const { editor, renderer } = setup([createShapeControlsPlugin()]);
    editor.commands.addRect(rect('r', 100, 100, 200, 160));
    editor.select(['r']);
    const revision = editor.getState().revision;
    drag(renderer, [116, 116], [146, 146]);
    expect(element(editor, 'r')).toMatchObject({ x: 100, y: 100, width: 200, height: 160, rx: 30, ry: 30 });
    expect(editor.getState().revision).toBe(revision + 1);
    // 再次拖动从当前圆角继续；超出时限制为短边一半
    drag(renderer, [130, 130], [280, 250]);
    expect(element(editor, 'r').rx).toBe(80);
    editor.commands.lockSelection();
    drag(renderer, [180, 180], [140, 140]);
    expect(element(editor, 'r')).toMatchObject({ rx: 80, x: 100, y: 100 });
  });

  it('拖动星形内顶点改变内径比，外框不变；修改角数时画布对象原地更新', () => {
    const { editor, renderer } = setup([createShapeControlsPlugin()]);
    editor.commands.addShape({ id: 's', geometry: { kind: 'star', points: 5, innerRatio: 0.4 }, x: 100, y: 100, width: 200, height: 200, rotation: 30, fill: '#f00' });
    editor.select(['s']);
    const obj = objectOf(renderer, 's') as Polygon;
    const coords = obj.oCoords as any;
    const handle = coords.ydInnerRadius;
    const center: [number, number] = [200, 200];
    const revision = editor.getState().revision;
    drag(renderer, [handle.x, handle.y], [center[0] + (handle.x - center[0]) * 1.8, center[1] + (handle.y - center[1]) * 1.8]);
    const el = element(editor, 's');
    expect(el.geometry.innerRatio).toBeGreaterThan(0.6);
    expect(el).toMatchObject({ x: 100, y: 100, width: 200, height: 200, rotation: 30 });
    expect(editor.getState().revision).toBe(revision + 1);
    expectInSync(editor, renderer, 's');

    editor.commands.updateShapeGeometry({ points: 8 });
    expect(objectOf(renderer, 's')).toBe(obj);
    expect(obj.points).toHaveLength(16);
    expectInSync(editor, renderer, 's');
    editor.commands.undo();
    // 撤销会重建画布对象
    expect((objectOf(renderer, 's') as Polygon).points).toHaveLength(10);
  });

  it('拖拽绘制矩形：反向拖动、Shift 等比、Alt 从中心；缩放画布后坐标仍正确', () => {
    const { editor, renderer, canvas } = setup([createDrawPlugin()]);
    const last = () => elements(editor).at(-1)! as any;
    editor.commands.startDrawing({ type: 'rect' });
    drag(renderer, [300, 200], [200, 140]);
    expect(last()).toMatchObject({ type: 'rect', x: 200, y: 140, width: 100, height: 60 });
    // 绘制后退出工具并选中新元素，画布恢复正常交互
    expect(editor.getState().session.overlay?.drawing).toBeNull();
    expect(editor.getState().session.selectionIds).toEqual([last().id]);
    expect(canvas).toMatchObject({ selection: true, skipTargetFind: false });

    editor.commands.startDrawing({ type: 'rect' });
    dragWith(renderer, [400, 300], [500, 340], { shiftKey: true });
    expect(last()).toMatchObject({ x: 400, y: 300, width: 100, height: 100 });
    editor.commands.startDrawing({ type: 'rect' });
    dragWith(renderer, [400, 300], [450, 320], { altKey: true });
    expect(last()).toMatchObject({ x: 350, y: 280, width: 100, height: 40 });

    editor.setViewport({ zoom: 0.5, x: 40, y: 30 });
    editor.commands.startDrawing({ type: 'shape', geometry: { kind: 'ellipse' } });
    drag(renderer, [20, 40], [140, 120]);
    expect(last()).toMatchObject({ type: 'shape', x: 20, y: 40, width: 120, height: 80 });
  });

  it('在已有元素上方绘制不会拖动它；单击插入默认尺寸；Esc 取消且不影响文档', () => {
    const { editor, renderer } = setup([createDrawPlugin()]);
    editor.commands.addRect(rect('r', 100, 100, 200, 160));
    editor.commands.startDrawing({ type: 'line', style: { endMarker: 'arrow' } });
    drag(renderer, [150, 150], [250, 200]);
    expect(element(editor, 'r')).toMatchObject({ x: 100, y: 100 });
    const line = elements(editor)[1] as any;
    expect(line).toMatchObject({ type: 'line', endMarker: 'arrow' });
    near(getLineEndpoints(line).start, 150, 150);
    near(getLineEndpoints(line).end, 250, 200);

    editor.commands.startDrawing({ type: 'shape', geometry: { kind: 'polygon', sides: 6 } });
    drag(renderer, [500, 300], [500, 300]);
    expect(elements(editor)[2]).toMatchObject({ x: 440, y: 240, width: 120, height: 120 });

    const { revision } = editor.getState();
    editor.commands.startDrawing({ type: 'rect' });
    press('mousedown', renderer.getCanvas()!.upperCanvasEl, [50, 50]);
    press('mousemove', document, [90, 90]);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    press('mouseup', document, [90, 90]);
    expect(editor.getState().revision).toBe(revision);
    expect(editor.getState().session.overlay?.drawing).toBeNull();
  });

  it('文字渲染为 Textbox，编辑退出写回文档并支持撤销，导出 SVG 包含文字内容', async () => {
    const { editor, renderer, canvas } = setup();
    editor.commands.addText({ id: 't1', text: 'Hello YDesign', x: 80, y: 90, width: 220, fontSize: 28, fill: '#dc2626', fontWeight: 'bold' });
    const obj = objectOf(renderer, 't1');
    expect(obj).toBeInstanceOf(Textbox);
    expect((obj as Textbox).text).toBe('Hello YDesign');

    // 模拟原地编辑文本后退出，自动同步回文档模型
    const tb = obj as Textbox;
    tb.set({ text: 'Updated Text' });
    tb.initDimensions();
    canvas.fire('text:editing:exited', { target: tb } as any);
    expect(element(editor, 't1').text).toBe('Updated Text');

    editor.commands.undo();
    expect(element(editor, 't1').text).toBe('Hello YDesign');

    const svg = await editor.commands.exportSVG();
    expect(svg).toContain('Hello YDesign');
  });
});

describe('文字编辑', () => {
  const LONG = 'Hello World 你好世界 ABCDEFG';
  const addText = (editor: HeadlessEditor, extra = {}) => {
    editor.commands.addText({ id: 't', text: LONG, x: 100, y: 100, width: 200, fontSize: 30, ...extra });
    editor.select(['t']);
  };
  const box = (renderer: FabricRenderer, id = 't') => objectOf(renderer, id) as Textbox;
  /** 元素左上角在页面上的位置（计入旋转） */
  const corner = (el: any) => {
    const rad = (el.rotation * Math.PI) / 180;
    const [cx, cy, w, h] = [el.x + el.width / 2, el.y + el.height / 2, (el.width * el.scaleX) / 2, (el.height * el.scaleY) / 2];
    return { x: cx - w * Math.cos(rad) + h * Math.sin(rad), y: cy - w * Math.sin(rad) - h * Math.cos(rad) };
  };
  const input = (obj: Textbox, value: string, caret = value.length) => {
    const area = obj.hiddenTextarea!;
    area.value = value;
    area.setSelectionRange(caret, caret);
    area.dispatchEvent(new InputEvent('input', { bubbles: true }));
  };
  const edit = async (editor: HeadlessEditor, renderer: FabricRenderer, start?: number, end?: number) => {
    expect(editor.commands.startTextEditing('t')).toBe(true);
    const obj = box(renderer);
    if (start !== undefined) {
      obj.setSelectionStart(start);
      obj.setSelectionEnd(end!);
      await flush();
    }
    return obj;
  };

  it('高度始终等于实际排版高度：添加、改字号、行高、字间距、换行后文档与画布一致，且只有一条历史', () => {
    const { editor, renderer } = setup();
    addText(editor, { height: 999 });
    expectInSync(editor, renderer, 't');
    let last = element(editor, 't').height;
    expect(last).toBeLessThan(200);
    for (const patch of [{ fontSize: 45 }, { lineHeight: 2 }, { charSpacing: 300 }]) {
      editor.commands.setTextStyle(patch);
      expect(element(editor, 't').height).toBeGreaterThan(last);
      expect(element(editor, 't')).toMatchObject({ x: 100, y: 100, ...patch });
      expectInSync(editor, renderer, 't');
      last = element(editor, 't').height;
    }
    editor.commands.setTextStyle({ splitByGrapheme: false });
    expect(element(editor, 't').width).toBeGreaterThan(400);
    expect(box(renderer)._textLines).toHaveLength(1);
    for (let i = 0; i < 4; i += 1) editor.commands.undo();
    expect(element(editor, 't')).toMatchObject({ fontSize: 30, width: 200 });
    expectInSync(editor, renderer, 't');
  });

  it('文字描边：先画描边再画填充（像素验证）、局部描边与 v2 JSON 往返', async () => {
    const { editor, renderer } = setup();
    addText(editor, { text: 'II', width: 500, fontSize: 240, fill: '#0000ff', stroke: '#ff0000', strokeWidth: 12 });
    const obj = box(renderer);
    expect(obj).toMatchObject({ paintFirst: 'stroke', strokeLineJoin: 'round', stroke: '#ff0000', strokeWidth: 12 });
    expectInSync(editor, renderer, 't');

    // 导出后扫描文字中点行：先画描边时填充盖住内半边描边，蓝色总宽大于红色总宽；填充先画则被压过
    const bitmap = await createImageBitmap(await editor.commands.exportImage());
    const el = element(editor, 't');
    const probe = document.createElement('canvas');
    probe.width = bitmap.width;
    probe.height = bitmap.height;
    const ctx = probe.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(bitmap, 0, 0);
    const row = ctx.getImageData(0, Math.round(el.y + el.height / 2), bitmap.width, 1).data;
    let blue = 0;
    let red = 0;
    for (let x = 0; x < bitmap.width; x += 1) {
      const r = row[x * 4];
      const b = row[x * 4 + 2];
      if (b > 150 && r < 120) blue += 1;
      else if (r > 150 && b < 120) red += 1;
    }
    expect(blue).toBeGreaterThan(0);
    expect(red).toBeGreaterThan(0);
    expect(blue).toBeGreaterThan(red);
    probe.width = probe.height = 0;

    // 局部描边只作用于选中部分，并在画布上立即生效
    await edit(editor, renderer, 0, 1);
    editor.commands.setTextStyle({ stroke: '#00ff00', strokeWidth: 30 });
    expect(element(editor, 't').styles).toEqual([{ start: 0, end: 1, style: { stroke: '#00ff00', strokeWidth: 30 } }]);
    expect(box(renderer).styles[0][0]).toMatchObject({ stroke: '#00ff00', strokeWidth: 30 });
    editor.commands.stopTextEditing();

    editor.loadDocument(editor.toJSON());
    expect(element(editor, 't')).toMatchObject({ stroke: '#ff0000', strokeWidth: 12 });
    expect(element(editor, 't').styles).toEqual([{ start: 0, end: 1, style: { stroke: '#00ff00', strokeWidth: 30 } }]);
    expect(box(renderer)).toMatchObject({ paintFirst: 'stroke', strokeLineJoin: 'round', stroke: '#ff0000', strokeWidth: 12 });
    expectInSync(editor, renderer, 't');
  });

  it.each([0, 30])('旋转 %i° 时四角等比缩放：字号（含局部字号）与宽度同步放大，换行与左上角不变', rotation => {
    const { editor, renderer } = setup();
    addText(editor, { rotation, x: 250, y: 150, styles: [{ start: 0, end: 5, style: { fontSize: 40, fill: '#ff0000' } }] });
    const before = element(editor, 't');
    const lines = box(renderer).textLines;
    const obj = box(renderer);
    obj.setCoords();
    const { br, tl } = obj.aCoords;
    const { canUndo } = editor.getState().history;
    expect(canUndo).toBe(true);
    const revision = editor.getState().revision;
    drag(renderer, [br.x, br.y], [tl.x + (br.x - tl.x) * 1.5, tl.y + (br.y - tl.y) * 1.5]);
    const after = element(editor, 't');
    const ratio = after.width / before.width;
    expect(ratio).toBeGreaterThan(1.3);
    expect(after.fontSize / before.fontSize).toBeCloseTo(ratio, 3);
    expect(after.styles[0].style.fontSize / 40).toBeCloseTo(ratio, 3);
    expect(after).toMatchObject({ scaleX: 1, scaleY: 1 });
    expect(box(renderer).textLines).toEqual(lines);
    expect(corner(after).x).toBeCloseTo(corner(before).x, 0);
    expect(corner(after).y).toBeCloseTo(corner(before).y, 0);
    expectInSync(editor, renderer, 't');
    expect(editor.getState().revision).toBe(revision + 1);
    editor.commands.undo();
    expect(element(editor, 't')).toMatchObject({ width: before.width, fontSize: 30 });
  });

  it.each([0, 40])('旋转 %i° 时拖动右边改变宽度：字号不变，重新换行，顶部不动', rotation => {
    const { editor, renderer } = setup();
    addText(editor, { rotation, x: 250, y: 150 });
    const before = element(editor, 't');
    const { tr, br, tl } = box(renderer).aCoords;
    const mid = [(tr.x + br.x) / 2, (tr.y + br.y) / 2];
    const ux = (tr.x - tl.x) / before.width;
    const uy = (tr.y - tl.y) / before.width;
    drag(renderer, [mid[0], mid[1]], [mid[0] - ux * 80, mid[1] - uy * 80]);
    const after = element(editor, 't');
    expect(after.width).toBeLessThan(140);
    expect(after.height).toBeGreaterThan(before.height);
    expect(after.fontSize).toBe(30);
    expect(corner(after).x).toBeCloseTo(corner(before).x, 1);
    expect(corner(after).y).toBeCloseTo(corner(before).y, 1);
    expectInSync(editor, renderer, 't');
  });

  it('文字与图形多选时等比缩放，字号同步；含文字的选区只有四角控制点', () => {
    const { editor, renderer, canvas } = setup();
    addText(editor);
    editor.commands.addRect(rect('r', 100, 250));
    editor.select(['t', 'r']);
    const active = canvas.getActiveObject()!;
    expect(active.isControlVisible('mr')).toBe(false);
    active.setCoords();
    const { br, tl } = active.aCoords;
    drag(renderer, [br.x, br.y], [tl.x + (br.x - tl.x) * 1.4, tl.y + (br.y - tl.y) * 1.4]);
    const ratio = element(editor, 't').width / 200;
    expect(ratio).toBeGreaterThan(1.2);
    expect(element(editor, 't').fontSize).toBeCloseTo(30 * ratio, 2);
    expect(element(editor, 'r').width).toBeCloseTo(100 * ratio, 2);
    expectInSync(editor, renderer, 't');
    expectInSync(editor, renderer, 'r');
  });

  it('局部样式：编辑中只改选中部分并立即显示，选区与编辑状态保留；光标状态下改整体', async () => {
    const { editor, renderer } = setup();
    addText(editor);
    const obj = await edit(editor, renderer, 0, 5);
    expect(editor.getState().session.overlay?.textEditing).toEqual({ elementId: 't', start: 0, end: 5 });
    editor.commands.setTextStyle({ fill: '#ff0000', fontSize: 50 });
    editor.commands.toggleTextStyle('linethrough');
    editor.commands.setSelectionStyle({ fill: '#00ff00' });
    expect(element(editor, 't').styles).toEqual([{ start: 0, end: 5, style: { fill: '#00ff00', fontSize: 50, linethrough: true } }]);
    expect(obj.getStyleAtPosition(4)).toMatchObject({ fill: '#00ff00', fontSize: 50, linethrough: true });
    expect(obj.getStyleAtPosition(5)).toEqual({});
    expect(obj).toMatchObject({ isEditing: true, selectionStart: 0, selectionEnd: 5 });
    expectInSync(editor, renderer, 't');

    obj.setSelectionStart(3);
    obj.setSelectionEnd(3);
    await flush();
    editor.commands.setTextStyle({ fontSize: 20 });
    expect(element(editor, 't')).toMatchObject({ fontSize: 20, styles: [{ start: 0, end: 5, style: { fill: '#00ff00', linethrough: true } }] });
    editor.commands.stopTextEditing();
    expect(editor.getState().session.overlay?.textEditing).toBeNull();
  });

  it('局部渐变色在画布上生效，继续输入与导出后仍保留', async () => {
    const { editor, renderer } = setup();
    addText(editor);
    const obj = await edit(editor, renderer, 0, 5);
    const fill = { type: 'linear' as const, angle: 90, stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }] };
    editor.commands.setTextStyle({ fill });
    expect(obj.getStyleAtPosition(0).fill).toBeInstanceOf(Gradient);
    obj.setSelectionStart(LONG.length);
    obj.setSelectionEnd(LONG.length);
    input(obj, `${LONG}!`);
    expect(element(editor, 't')).toMatchObject({ text: `${LONG}!`, styles: [{ start: 0, end: 5, style: { fill } }] });
    const svg: string = await editor.commands.exportSVG();
    expect(svg.match(/<linearGradient/g)).toHaveLength(1);
    expect(svg).toContain(`url(#${/<linearGradient id="([^"]+)"/.exec(svg)![1]})`);
  });

  it.each([0, 90])('旋转 %i° 时输入换行：顶部不动，文档实时更新，局部样式随文字移动', async rotation => {
    const { editor, renderer } = setup();
    addText(editor, { rotation, x: 250, y: 150, styles: [{ start: 6, end: 11, style: { fill: '#ff0000' } }] });
    const before = element(editor, 't');
    const obj = await edit(editor, renderer, 0, 0);
    input(obj, `AB\n${LONG}`, 3);
    const after = element(editor, 't');
    expect(after.text).toBe(`AB\n${LONG}`);
    expect(after.styles).toEqual([{ start: 9, end: 14, style: { fill: '#ff0000' } }]);
    expect(after.height).toBeGreaterThan(before.height);
    expect(corner(after).x).toBeCloseTo(corner(before).x, 1);
    expect(corner(after).y).toBeCloseTo(corner(before).y, 1);
    expectInSync(editor, renderer, 't');
    expect(obj.isEditing).toBe(true);
  });

  it('输入法组字期间不写入文档，完成后一次写入', async () => {
    const { editor, renderer } = setup();
    addText(editor, { text: '你' });
    const obj = await edit(editor, renderer, 1, 1);
    const { revision } = editor.getState();
    const area = obj.hiddenTextarea!;
    area.dispatchEvent(new CompositionEvent('compositionstart'));
    input(obj, '你h');
    input(obj, '你hao');
    expect(editor.getState().revision).toBe(revision);
    input(obj, '你好');
    area.dispatchEvent(new CompositionEvent('compositionend'));
    expect(element(editor, 't').text).toBe('你好');
    expect(editor.getState().revision).toBe(revision + 1);
  });

  it('编辑中撤销、重做：恢复内容并保持编辑状态', async () => {
    const { editor, renderer } = setup();
    addText(editor, { text: 'abc' });
    const obj = await edit(editor, renderer, 3, 3);
    input(obj, 'abcd');
    editor.commands.undo();
    expect(element(editor, 't').text).toBe('abc');
    expect(box(renderer)).not.toBe(obj);
    expect(box(renderer)).toMatchObject({ isEditing: true, text: 'abc', selectionStart: 3 });
    expect(document.activeElement).toBe(box(renderer).hiddenTextarea);
    editor.commands.redo();
    expect(box(renderer)).toMatchObject({ isEditing: true, text: 'abcd' });
    // 撤销到元素添加之前：编辑状态一并清除
    editor.commands.undo();
    editor.commands.undo();
    expect(editor.getState().session.overlay?.textEditing).toBeNull();
    expect(document.querySelectorAll('textarea[data-fabric]')).toHaveLength(0);
  });

  it('清空文字：编辑中可撤销，退出后删除元素；由切换选区触发的退出同样生效', async () => {
    const { editor, renderer } = setup();
    addText(editor, { text: 'abc' });
    editor.commands.addRect(rect('r', 400, 300));
    input(await edit(editor, renderer), '');
    expect(element(editor, 't').text).toBe('');
    editor.commands.undo();
    expect(element(editor, 't').text).toBe('abc');
    input(box(renderer), '');
    editor.select(['r']);
    await flush();
    expect(elements(editor).map(el => el.id)).toEqual(['r']);
  });

  it('编辑中锁定、删除、切页都会结束编辑，且不留下输入框', async () => {
    const { editor, renderer } = setup();
    addText(editor);
    const finished = () => {
      expect(editor.getState().session.overlay?.textEditing).toBeNull();
      expect(document.querySelectorAll('textarea[data-fabric]')).toHaveLength(0);
    };
    await edit(editor, renderer);
    editor.commands.lockSelection();
    finished();
    expect(editor.commands.startTextEditing('t')).toBe(false);
    expect(box(renderer).lockMovementX).toBe(true);
    editor.commands.unlockSelection();
    expect(box(renderer).lockMovementX).toBe(false);

    await edit(editor, renderer);
    const first = editor.getState().session.activePageId;
    editor.commands.addPage({ id: 'p2', width: 720, height: 480, background: '#ffffff', children: [] });
    expect(box(renderer).isEditing).toBe(true);
    editor.setActivePage('p2');
    finished();
    editor.setActivePage(first);
    editor.select(['t']);
    await edit(editor, renderer);
    editor.commands.deleteSelection();
    await flush();
    finished();
    expect(elements(editor)).toHaveLength(0);
  });

  it('组内文字：组合、缩放组、解组后画面不变，字号折算正确', () => {
    const { editor, renderer } = setup();
    addText(editor);
    editor.commands.addRect(rect('r', 100, 250));
    editor.select(['t', 'r']);
    editor.commands.groupSelection();
    const [groupId] = editor.getState().session.selectionIds;
    editor.commands.updateElement(groupId, { scaleX: 1.5, scaleY: 1.5 });
    const group = objectOf(renderer, groupId) as Group;
    const before = visual(group.getObjects().find(o => o instanceof Textbox)!);
    editor.commands.ungroupSelection();
    const after = visual(box(renderer));
    for (const key of ['cx', 'cy', 'width', 'height'] as const) expect(after[key]).toBeCloseTo(before[key], 1);
    expect(element(editor, 't')).toMatchObject({ fontSize: 45, width: 300, scaleX: 1 });
  });

  it('自定义字体加载完成后重新排版，不产生历史', async () => {
    const { editor, renderer } = setup();
    const family = `Late${Date.now()}`;
    addText(editor, { text: 'iiiiiiiiiiiiiiiiiiii', fontFamily: family, splitByGrapheme: false, width: 20 });
    const before = element(editor, 't').width;
    editor.commands.undo();
    editor.commands.redo();
    const { history } = editor.getState();
    const face = new FontFace(family, 'local("Courier New"), local("CourierNewPSMT"), local("Menlo")');
    document.fonts.add(face);
    await document.fonts.load(`16px "${family}"`);
    await load();
    expect(box(renderer).width).not.toBeCloseTo(before, 0);
    expectInSync(editor, renderer, 't');
    expect(editor.getState().history).toEqual(history);
    document.fonts.delete(face);
  });

  it('v2 JSON 往返：局部样式、换行、行高与字间距在画布上的结果一致', () => {
    const { editor, renderer } = setup();
    addText(editor, { text: '第一行\nHello', lineHeight: 1.6, charSpacing: 120, styles: [{ start: 1, end: 6, style: { fill: '#ff0000', linethrough: true } }] });
    const before = element(editor, 't');
    editor.loadDocument(editor.toJSON());
    const after = element(editor, 't');
    expect(after).toMatchObject({ text: before.text, styles: before.styles, lineHeight: 1.6, charSpacing: 120, splitByGrapheme: true });
    for (const key of ['x', 'y', 'width', 'height']) expect(after[key]).toBeCloseTo(before[key], 2);
    expect(box(renderer).styles[1][0]).toMatchObject({ fill: '#ff0000', linethrough: true });
    expect(getElementBounds(after).minY).toBeCloseTo(100, 2);
  });
});

describe('文档字体', () => {
  // 字体表是页面级的，每个用例使用不同的字体名
  let serial = 0;
  const fontName = () => `Font${Date.now()}${serial++}`;
  const PACIFICO = '/fonts/pacifico-400.woff2';
  const box = (renderer: FabricRenderer) => objectOf(renderer, 't') as Textbox;
  const add = (editor: HeadlessEditor, props: Record<string, unknown> = {}) => {
    editor.commands.addText({ id: 't', text: 'Wide enough to measure', x: 60, y: 60, width: 500, fontSize: 40, ...props });
    editor.select(['t']);
  };
  const ready = (family: string) => expect.poll(() => [...document.fonts].filter(f => f.family.includes(family)).map(f => f.status)).toEqual(['loaded']);
  const lineWidth = (renderer: FabricRenderer) => box(renderer).calcTextWidth();

  it('载入文档后自动下载并重新排版，不产生历史', async () => {
    const family = fontName();
    const source = setup();
    add(source.editor);
    const file = { ...source.editor.toJSON(), fonts: [{ fontFamily: family, url: PACIFICO }] };
    (file.pages[0].children[0] as any).fontFamily = family;

    const { editor, renderer } = setup();
    editor.loadDocument(file);
    const fallback = lineWidth(renderer);
    await ready(family);
    await expect.poll(() => lineWidth(renderer)).not.toBeCloseTo(fallback, 0);
    expect(editor.getState().history.canUndo).toBe(false);
    expect(element(editor, 't').height).toBeCloseTo(box(renderer).height, 1);
    expect(getElementBounds(element(editor, 't')).minY).toBeCloseTo(60, 1);
  });

  it('只下载用到的字体；选择目录字体后生效，撤销恢复', async () => {
    const [used, unused] = [fontName(), fontName()];
    const { editor, renderer } = setup([], { defaultPlugins: { fonts: { catalog: [used, unused].map(fontFamily => ({ fontFamily, url: PACIFICO })) } } });
    add(editor);
    const before = lineWidth(renderer);
    editor.commands.setTextStyle({ fontFamily: used });
    await ready(used);
    await expect.poll(() => lineWidth(renderer)).not.toBeCloseTo(before, 0);
    expect([...document.fonts].find(f => f.family.includes(unused))!.status).toBe('unloaded');
    editor.commands.undo();
    expect(lineWidth(renderer)).toBeCloseTo(before, 1);
    expect(editor.toJSON().fonts).toEqual([]);
    editor.commands.redo();
    expect(lineWidth(renderer)).not.toBeCloseTo(before, 0);
  });

  it('局部字体与粗体字形分别加载', async () => {
    const family = fontName();
    const { editor } = setup();
    editor.commands.addFont({
      fontFamily: family,
      styles: [
        { src: 'url("/fonts/oswald-400.woff2")', fontWeight: 'normal' },
        { src: 'url("/fonts/oswald-700.woff2")', fontWeight: 'bold' },
      ],
    });
    add(editor, { styles: [{ start: 0, end: 4, style: { fontFamily: family, fontWeight: 'bold' } }] });
    const status = () => Object.fromEntries([...document.fonts].filter(f => f.family.includes(family)).map(f => [f.weight, f.status]));
    await expect.poll(status).toEqual({ normal: 'unloaded', bold: 'loaded' });
  });

  it('加载失败时触发一次 font:error，文字仍可编辑和导出', async () => {
    const family = fontName();
    const { editor } = setup();
    const errors: string[] = [];
    editor.on('font:error', event => errors.push(event.fontFamily));
    editor.commands.addFont({ fontFamily: family, url: '/fonts/missing.woff2' });
    add(editor, { fontFamily: family });
    await expect.poll(() => errors).toEqual([family]);
    editor.commands.setTextStyle({ fontSize: 50 });
    await flush();
    expect(errors).toEqual([family]);
    expect((await editor.commands.exportImage()).size).toBeGreaterThan(0);
    await expect(editor.commands.loadFont(family)).rejects.toBeTruthy();
    // 换成可用的地址后恢复
    editor.commands.addFont({ fontFamily: family, url: PACIFICO });
    await editor.commands.loadFont(family);
    await ready(family);
  });

  it('立即导出也使用正确字体；SVG 默认内嵌字体，也可只写绝对地址', async () => {
    const family = fontName();
    const { editor } = setup();
    editor.commands.addFont({ fontFamily: family, url: PACIFICO });
    add(editor, { fontFamily: family });
    const pixels = async () => {
      const bitmap = await createImageBitmap(await editor.commands.exportImage());
      const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
      ctx.drawImage(bitmap, 0, 0);
      return ctx.getImageData(0, 0, bitmap.width, bitmap.height).data.reduce((sum, v) => sum + v, 0);
    };
    const first = await pixels();
    await ready(family);
    await flush();
    expect(await pixels()).toBe(first);

    expect(await editor.commands.exportSVG()).toMatch(/src: url\("data:[^"]+;base64,/);
    const svg: string = await editor.commands.exportSVG({ embedFonts: false });
    const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(parsed.querySelector('parsererror')).toBeNull();
    expect(parsed.querySelector('style')!.textContent).toContain(`url("${location.origin}${PACIFICO}")`);
  });
});

describe('分条导出 PNG', () => {
  const PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#f97316"/><stop offset="1" stop-color="#0ea5e9"/></linearGradient></defs><rect width="300" height="200" fill="url(#g)"/><circle cx="150" cy="100" r="70" fill="#fff"/></svg>')}`;
  const read = async (blob: Blob) => {
    const bitmap = await createImageBitmap(blob);
    const el = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = el.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(bitmap, 0, 0);
    return { width: bitmap.width, height: bitmap.height, data: ctx.getImageData(0, 0, bitmap.width, bitmap.height).data };
  };
  /** 差异超过 `tolerance` 的像素占比与最大差异 */
  const compare = async (a: Blob, b: Blob, tolerance = 4) => {
    const [x, y] = [await read(a), await read(b)];
    expect([x.width, x.height]).toEqual([y.width, y.height]);
    let count = 0;
    let max = 0;
    for (let i = 0; i < x.data.length; i += 1) {
      const diff = Math.abs(x.data[i] - y.data[i]);
      if (diff > max) max = diff;
      if (diff > tolerance) count += 1;
    }
    return { ratio: count / x.data.length, max };
  };
  /** 内容铺满整页，投影、半透明组和渐变都跨过接缝；`slanted` 时加入斜边、文字与滤镜图片 */
  const fill = (editor: HeadlessEditor, width: number, height: number, slanted: boolean) => {
    editor.commands.updatePage({ width, height, background: { type: 'linear', angle: 30, stops: [{ offset: 0, color: 'rgba(255,255,255,0.4)' }, { offset: 1, color: '#bae6fd' }] } });
    const shadow = { color: 'rgba(0,0,0,0.6)', blur: 24, offsetX: 14, offsetY: 18 };
    for (let i = 0; i * 160 < width; i += 1) {
      const x = i * 160;
      editor.commands.addRect({ id: `r${i}`, x: x + 10, y: height * 0.1, width: 90, height: height * 0.75, rotation: slanted ? 12 : 0, fill: '#8b5cf6', stroke: '#111827', strokeWidth: 3, shadow });
      editor.commands.addRect({ id: `a${i}`, x: x + 60, y: height * 0.3, width: 70, height: height * 0.4, fill: '#ef4444' });
      editor.commands.addRect({ id: `b${i}`, x: x + 90, y: height * 0.35, width: 70, height: height * 0.45, fill: '#22c55e' });
      editor.select([`a${i}`, `b${i}`]);
      editor.commands.groupSelection();
      const [group] = editor.getState().session.selectionIds;
      editor.commands.updateElement(group, { opacity: 0.5, rotation: slanted ? 8 : 0, ...(i % 2 ? { shadow } : {}) });
    }
    if (!slanted) return;
    editor.commands.addImage({ id: 'photo', src: PHOTO, x: width * 0.3, y: height * 0.15, width: width * 0.35, height: height * 0.7, rotation: 5 });
    editor.commands.applyImageFilters('photo', [{ type: 'Blur', blur: 0.1 }]);
    editor.commands.addText({ id: 'text', text: '分条导出 Tiled export 没有接缝', x: width * 0.05, y: height * 0.4, width: width * 0.9, fontSize: 40, rotation: -6, shadow });
  };

  it.each([
    ['上下分条', 900, 1000, 4],
    ['左右分块', 1000, 100, 8],
  ])('%s：与一次绘制的结果一致，没有接缝', async (_name, width, height, multiplier) => {
    const { editor } = setup();
    fill(editor, width, height, false);
    const progress: number[] = [];
    const direct = await editor.commands.exportImage({ multiplier, strategy: 'direct' });
    const tiled = await editor.commands.exportImage({ multiplier, strategy: 'tiled', dpi: 150, onProgress: (ratio: number) => progress.push(ratio) });
    expect((await compare(direct, tiled)).max).toBeLessThanOrEqual(4);
    expect(progress.at(-1)).toBe(1);
    const head = new DataView(await tiled.slice(33, 54).arrayBuffer());
    expect([head.getUint32(4), head.getUint32(8)]).toEqual([0x70485973, 5906]);

    // 斜边与文字只允许边缘像素的抗锯齿有细微差别
    editor.commands.importJSON({ ...editor.toJSON(), pages: [{ ...editor.toJSON().pages[0], children: [] }] });
    fill(editor, width, height, true);
    const [a, b] = [await editor.commands.exportImage({ multiplier, strategy: 'direct' }), await editor.commands.exportImage({ multiplier, strategy: 'tiled' })];
    expect((await compare(a, b, 16)).ratio).toBeLessThan(0.0005);
  });

  it('超出预算时自动分条；半透明的组放大后边缘清晰', async () => {
    const { editor } = setup();
    editor.commands.addRect({ id: 'a', x: 100, y: 100, width: 400, height: 200, fill: '#000' });
    editor.commands.addRect({ id: 'b', x: 200, y: 150, width: 400, height: 200, fill: '#000' });
    editor.select(['a', 'b']);
    editor.commands.groupSelection();
    editor.commands.updateElement(editor.getState().session.selectionIds[0], { opacity: 0.5 });
    const options = { multiplier: 10, maxArea: 10_000_000 };
    expect(editor.commands.inspectExport(options)).toMatchObject({ strategy: 'tiled', feasible: true });
    const { width, data } = await read(await editor.commands.exportImage(options));
    expect(width).toBe(7200);
    const row = data.subarray(2000 * width * 4, 2001 * width * 4);
    const values = new Map<number, number>();
    for (let x = 0; x < width; x += 1) values.set(row[x * 4], (values.get(row[x * 4]) ?? 0) + 1);
    // 只有底色与统一的半透明色，重叠处不加深，边缘没有大片过渡色
    const main = [...values].filter(([, count]) => count > 10).map(([value]) => value);
    expect(main).toHaveLength(2);
    expect(width - main.reduce((sum, value) => sum + values.get(value)!, 0)).toBeLessThan(6);
  });

  it('带蒙版的图片：放大后边缘清晰，分条与一次绘制一致，投影与透明度按形状生效', async () => {
    const { editor } = setup();
    editor.commands.updatePage({ background: '#ffffff' });
    const BLACK = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200"/></svg>')}`;
    editor.commands.addImage({ id: 'm', src: BLACK, x: 60, y: 90, width: 600, height: 300 });
    editor.commands.updateElement('m', { mask: { kind: 'ellipse' } });
    const sharp = await read(await editor.commands.exportImage());
    // 椭圆外的包围盒角落是白底，确认蒙版确实生效
    expect([...sharp.data.subarray((95 * sharp.width + 65) * 4, (95 * sharp.width + 65) * 4 + 3)]).toEqual([255, 255, 255]);
    const { width, data } = await read(await editor.commands.exportImage({ multiplier: 10, strategy: 'tiled' }));
    const row = data.subarray(2400 * width * 4, 2401 * width * 4);
    let soft = 0;
    for (let x = 0; x < width; x += 1) if (row[x * 4] > 4 && row[x * 4] < 251) soft += 1;
    expect([row[3600 * 4], row[590 * 4]]).toEqual([0, 255]);
    expect(soft).toBeLessThan(6);

    // 单独、旋转翻转并带投影、位于半透明组内三种情况都跨过接缝
    const shadow = { color: '#ff0000', blur: 10, offsetX: 40, offsetY: 0 };
    editor.commands.updateElement('m', { src: PHOTO, width: 200, height: 400, y: 40, x: 20 });
    editor.commands.addImage({ id: 's', src: PHOTO, x: 240, y: 40, width: 200, height: 400 });
    editor.commands.updateElement('s', { rotation: 10, flipX: true, opacity: 0.8, shadow, mask: { kind: 'star', points: 5, innerRatio: 0.45 } });
    editor.commands.addImage({ id: 'g1', src: PHOTO, x: 500, y: 40, width: 180, height: 400 });
    editor.commands.updateElement('g1', { mask: { kind: 'polygon', sides: 3 } });
    editor.commands.addRect({ id: 'g2', x: 480, y: 300, width: 120, height: 100, fill: '#111827' });
    editor.select(['g1', 'g2']);
    editor.commands.groupSelection();
    editor.commands.updateElement(editor.getState().session.selectionIds[0], { opacity: 0.5 });
    const direct = await editor.commands.exportImage({ multiplier: 6, strategy: 'direct' });
    const tiled = await editor.commands.exportImage({ multiplier: 6, strategy: 'tiled' });
    expect((await compare(direct, tiled, 16)).ratio).toBeLessThan(0.0005);
    const small = await read(await editor.commands.exportImage());
    const at = (x: number, y: number) => [...small.data.subarray((y * small.width + x) * 4, (y * small.width + x) * 4 + 3)];
    // 星形与三角形外的包围盒角落没有图片；星形图片带投影，角落也不应出现矩形投影
    expect(at(248, 48)).toEqual([255, 255, 255]);
    expect(at(508, 48)).toEqual([255, 255, 255]);
    expect(at(340, 240)).not.toEqual([255, 255, 255]);
  });

  it('可取消；浏览器画不下的 JPEG 直接报错，不会得到空白图', async () => {
    const { editor } = setup();
    editor.commands.addRect({ id: 'a', x: 100, y: 100, width: 400, height: 200, fill: '#000' });
    const controller = new AbortController();
    const seen: number[] = [];
    const task = editor.commands.exportImage({
      multiplier: 12,
      strategy: 'tiled',
      signal: controller.signal,
      onProgress: (ratio: number) => {
        seen.push(ratio);
        controller.abort();
      },
    });
    await expect(task).rejects.toMatchObject({ name: 'AbortError' });
    expect(seen).toHaveLength(1);
    await expect(editor.commands.exportImage({ format: 'jpeg', multiplier: 200 })).rejects.toThrow('浏览器无法生成');
  });
});
