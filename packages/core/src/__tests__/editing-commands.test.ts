import { describe, expect, it, vi } from 'vitest';
import { checkExportFeasibility, createEditor, importDocument, getElementBounds, type HeadlessEditor } from '../headless';

const setup = (rects: Array<Record<string, unknown>>) => {
  const editor = createEditor({ width: 1000, height: 800 });
  for (const r of rects) editor.commands.addRect({ width: 100, height: 60, ...r });
  return editor;
};
const children = (e: HeadlessEditor) => e.getState().document.pages[0].children;
const el = (e: HeadlessEditor, id: string) => children(e).find(c => c.id === id)! as any;
const order = (e: HeadlessEditor) => children(e).map(c => c.id);
const revision = (e: HeadlessEditor) => e.getState().revision;

describe('对齐与分布', () => {
  const rects = [
    { id: 'a', x: 10, y: 20 },
    { id: 'b', x: 200, y: 150, width: 50, height: 40 },
    { id: 'c', x: 600, y: 500 },
  ];

  it.each([
    ['left', { a: 10, b: 10, c: 10 }, 'x'],
    ['center', { a: 305, b: 330, c: 305 }, 'x'],
    ['right', { a: 600, b: 650, c: 600 }, 'x'],
    ['top', { a: 20, b: 20, c: 20 }, 'y'],
    ['middle', { a: 260, b: 270, c: 260 }, 'y'],
    ['bottom', { a: 500, b: 520, c: 500 }, 'y'],
  ] as const)('多选 %s 对齐到选区', (mode, expected, axis) => {
    const e = setup(rects);
    e.select(['a', 'b', 'c']);
    const before = revision(e);
    e.commands.alignSelection(mode);
    for (const [id, value] of Object.entries(expected)) expect(el(e, id)[axis]).toBe(value);
    expect(revision(e)).toBe(before + 1);
  });

  it('旋转、缩放后的元素按可见包围盒贴齐页面', () => {
    const e = setup([{ id: 'a', x: 300, y: 300, rotation: 30, scaleX: 2 }]);
    e.commands.updateElement('a', { rotation: 30, scaleX: 2 });
    e.select(['a']);
    e.commands.alignSelection('left');
    e.commands.alignSelection('bottom');
    const b = getElementBounds(el(e, 'a'));
    expect(b.minX).toBeCloseTo(0, 3);
    expect(b.maxY).toBeCloseTo(800, 3);
  });

  it.each(['horizontal', 'vertical'] as const)('%s 分布后间距相等、首尾不动，与选择顺序无关', direction => {
    const e = setup(rects);
    e.select(['c', 'a', 'b']);
    e.commands.distributeSelection(direction);
    const [a, b, c] = ['a', 'b', 'c'].map(id => getElementBounds(el(e, id)));
    const [min, max] = direction === 'horizontal' ? (['minX', 'maxX'] as const) : (['minY', 'maxY'] as const);
    expect(b[min] - a[max]).toBeCloseTo(c[min] - b[max], 3);
    expect(el(e, 'a')).toMatchObject({ x: 10, y: 20 });
    expect(el(e, 'c')).toMatchObject({ x: 600, y: 500 });
  });

  it('不足 3 个或含锁定元素时不分布，锁定元素不被对齐移动', () => {
    const e = setup(rects);
    e.commands.updateElement('b', { locked: true });
    e.select(['a', 'b', 'c']);
    const before = revision(e);
    e.commands.distributeSelection('horizontal');
    expect(revision(e)).toBe(before);
    e.commands.alignSelection('left');
    expect(el(e, 'b').x).toBe(200);
    expect(el(e, 'c').x).toBe(10);
  });
});

describe('复制、删除、透明度与图层', () => {
  it('复制组合时全部后代使用新 id，选中副本，一次撤销即可还原', () => {
    const e = setup([{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 200, y: 0 }]);
    e.select(['a', 'b']);
    e.commands.groupSelection('g');
    const [copyId] = e.commands.duplicateSelection();
    const copy = el(e, copyId);
    expect(copy).toMatchObject({ x: 20, y: 20 });
    const ids = [copyId, ...copy.children.map((c: any) => c.id)];
    expect(new Set([...ids, 'g', 'a', 'b']).size).toBe(6);
    expect(e.getState().session.selectionIds).toEqual([copyId]);
    e.commands.undo();
    expect(order(e)).toEqual(['g']);
  });

  it('批量删除只产生一条历史并清空选区', () => {
    const e = setup([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
    e.select(['a', 'c']);
    e.commands.deleteSelection();
    expect(order(e)).toEqual(['b']);
    expect(e.getState().session.selectionIds).toEqual([]);
    e.commands.undo();
    expect(order(e)).toEqual(['a', 'b', 'c']);
  });

  it('连续调整透明度合并为一条历史，停顿后另起一条，并限制在 0~1', () => {
    vi.useFakeTimers();
    try {
      const e = setup([{ id: 'a' }]);
      e.select(['a']);
      for (const v of [0.9, 0.7, 0.5]) e.commands.setSelectionOpacity(v);
      vi.advanceTimersByTime(1000);
      e.commands.setSelectionOpacity(-3);
      expect(el(e, 'a').opacity).toBe(0);
      e.commands.undo();
      expect(el(e, 'a').opacity).toBe(0.5);
      e.commands.undo();
      expect(el(e, 'a').opacity).toBe(1);
      e.commands.redo();
      expect(el(e, 'a').opacity).toBe(0.5);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    ['forward', ['c', 'a', 'b', 'd']],
    ['front', ['c', 'd', 'a', 'b']],
    ['backward', ['a', 'b', 'c', 'd']],
    ['back', ['a', 'b', 'c', 'd']],
  ] as const)('多选 %s 时保持相对顺序', (mode, expected) => {
    const e = setup([{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]);
    e.select(['b', 'a']);
    e.commands.arrangeSelection(mode);
    expect(order(e)).toEqual(expected);
  });

  it('selectAll 跳过锁定元素，仍可选中未锁定项以便打组', () => {
    const e = setup([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
    e.select(['b']);
    e.commands.lockSelection();
    e.commands.selectAll();
    expect(e.getState().session.selectionIds).toEqual(['a', 'c']);
    e.commands.groupSelection('g');
    expect(order(e)).toEqual(['b', 'g']);
    expect(el(e, 'b').locked).toBe(true);
  });
});

describe('页面背景', () => {
  it('支持纯色、透明与渐变，并归一化停靠点', () => {
    const e = setup([{ id: 'a' }]);
    const page = () => e.getState().document.pages[0] as any;
    e.commands.updatePage({ background: 'rgba(255,0,0,0.5)' });
    expect(page().background).toBe('rgba(255,0,0,0.5)');
    e.commands.updatePage({
      background: { type: 'linear', angle: 450, stops: [{ offset: 1, color: '#0000ff' }, { offset: 0, color: '#ff0000' }] },
    });
    expect(page().background).toEqual({
      type: 'linear',
      angle: 90,
      stops: [
        { offset: 0, color: '#ff0000' },
        { offset: 1, color: '#0000ff' },
      ],
    });
    e.commands.updatePage({ background: { bogus: true } });
    expect(page().background.type).toBe('linear');
  });

  it('相同 mergeKey 的背景调整合并为一条历史', () => {
    vi.useFakeTimers();
    try {
      const e = setup([{ id: 'a' }]);
      for (const bg of ['#111111', '#222222', '#333333']) e.commands.updatePage({ background: bg }, 'page-background');
      vi.advanceTimersByTime(1000);
      e.commands.updatePage({ background: 'transparent' }, 'page-background');
      expect((e.getState().document.pages[0] as any).background).toBe('transparent');
      e.commands.undo();
      expect((e.getState().document.pages[0] as any).background).toBe('#333333');
      e.commands.undo();
      expect((e.getState().document.pages[0] as any).background).toBe('#ffffff');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('视口与多页', () => {
  it('无渲染器时也能缩放，且受上下限约束', () => {
    const e = createEditor({ defaultPlugins: { viewport: { minZoom: 0.5, maxZoom: 2 } } });
    e.commands.setZoom(10);
    expect(e.getState().session.viewport.zoom).toBe(2);
    e.commands.setZoom(0.01);
    expect(e.getState().session.viewport.zoom).toBe(0.5);
    e.commands.setZoom(NaN);
    expect(e.getState().session.viewport.zoom).toBe(0.5);
  });

  it('删除当前页后切到有效页面并通知订阅者', () => {
    const e = setup([{ id: 'a' }]);
    const first = e.getState().session.activePageId;
    e.commands.addPage({ id: 'p2', name: 'p2', width: 100, height: 100, background: '#fff', children: [] });
    e.setActivePage('p2');
    const onPage = vi.fn();
    e.on('page:changed', onPage);
    e.commands.removePage('p2');
    expect(e.getState().session.activePageId).toBe(first);
    expect(onPage).toHaveBeenCalledWith({ pageId: first });
  });
});

describe('快捷键扩展', () => {
  it('可追加、覆盖、禁用默认快捷键', () => {
    const target = new EventTarget();
    vi.stubGlobal('window', target);
    try {
      const custom = vi.fn();
      const e = createEditor({
        defaultPlugins: { hotkeys: { bindings: { 'mod+e': custom, 'mod+a': false, escape: () => false } } },
      });
      e.commands.addRect({ id: 'a' });
      const press = (key: string, init = {}) => {
        const event = Object.assign(new Event('keydown', { cancelable: true }), { key, ...init });
        target.dispatchEvent(event);
        return event;
      };
      expect(press('e', { ctrlKey: true }).defaultPrevented).toBe(true);
      expect(custom).toHaveBeenCalledTimes(1);
      expect(press('a', { metaKey: true }).defaultPrevented).toBe(false);
      expect(e.getState().session.selectionIds).toEqual([]);
      e.select(['a']);
      press('Escape');
      expect(e.getState().session.selectionIds).toEqual(['a']);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('图形样式', () => {
  it('只作用于支持该样式的元素，连续调整合并为一条历史', () => {
    const e = createEditor();
    e.commands.addRect({ id: 'a' });
    e.commands.addImage({ id: 'b', src: 'x' });
    e.select(['a', 'b']);
    for (const strokeWidth of [1, 2, 3]) e.commands.setSelectionStyle({ strokeWidth });
    e.commands.setSelectionStyle({ cornerRadius: 8, strokeAlign: 'inside' });
    const [a, b] = e.getState().document.pages[0].children as any[];
    expect(a).toMatchObject({ strokeWidth: 3, stroke: '#000000', rx: 8, ry: 8, strokeAlign: 'inside' });
    expect(b).toMatchObject({ strokeWidth: 3 });
    expect(b).not.toHaveProperty('rx');
    expect(b).not.toHaveProperty('strokeAlign');
    e.commands.undo();
    e.commands.undo();
    expect((e.getState().document.pages[0].children[0] as any).strokeWidth).toBeUndefined();
    const { revision } = e.getState();
    e.commands.setSelectionStyle({ shadow: null });
    expect(e.getState().revision).toBe(revision);
  });

  it('图片描边只接受纯色，渐变取首个颜色', () => {
    const e = createEditor();
    e.commands.addImage({ id: 'b', src: 'x' });
    e.select(['b']);
    e.commands.setSelectionStyle({ stroke: { type: 'linear', stops: [{ offset: 0, color: '#00ff00' }, { offset: 1, color: '#000000' }] }, strokeWidth: 4 });
    expect(e.getState().document.pages[0].children[0]).toMatchObject({ stroke: '#00ff00', strokeWidth: 4 });
  });

  it('投影与虚线经 v2 JSON 往返保持不变', () => {
    const shadow = { color: '#000000', blur: 4, offsetX: 2, offsetY: 3 };
    const editor = createEditor({ width: 100, height: 100 });
    editor.commands.addRect({ id: 'a', x: 0, y: 0, width: 10, height: 10, fill: '#f00', stroke: '#000', strokeWidth: 5, strokeDash: [2, 1], shadow });
    const { document } = importDocument(editor.toJSON());
    expect(document.pages[0].children[0]).toMatchObject({ strokeDash: [2, 1], shadow });
  });
});

describe('统一 shape 模型与文档导入导出', () => {
  it('addShape 与 replaceShape 保留样式与几何，可撤销，锁定元素不替换', () => {
    const e = createEditor();
    e.commands.addShape({
      id: 's1',
      geometry: { kind: 'ellipse' },
      x: 40,
      y: 50,
      width: 120,
      height: 80,
      fill: '#2563eb',
      stroke: '#000000',
      strokeWidth: 4,
    });
    e.select(['s1']);
    e.commands.replaceShape({ kind: 'star', points: 5, innerRatio: 0.45 });
    expect(e.getState().document.pages[0].children[0]).toMatchObject({
      type: 'shape',
      x: 40,
      y: 50,
      width: 120,
      height: 80,
      fill: '#2563eb',
      strokeWidth: 4,
      geometry: { kind: 'star', points: 5, innerRatio: 0.45 },
    });
    e.commands.undo();
    expect((e.getState().document.pages[0].children[0] as any).geometry).toEqual({ kind: 'ellipse' });
    e.commands.lockSelection();
    e.commands.replaceShape({ kind: 'polygon', sides: 6 });
    expect((e.getState().document.pages[0].children[0] as any).geometry).toEqual({ kind: 'ellipse' });
  });

  it('椭圆、多边形与路径经 v2 JSON 往返保持几何', () => {
    const editor = createEditor({ width: 500, height: 500 });
    editor.commands.addShape({ id: 'c1', geometry: { kind: 'ellipse' }, x: 10, y: 20, width: 100, height: 100, fill: '#f00' });
    editor.commands.addShape({ id: 't1', geometry: { kind: 'polygon', sides: 3 }, x: 50, y: 60, width: 80, height: 70, fill: '#00f' });
    editor.commands.addShape({ id: 'p1', geometry: { kind: 'path', d: 'M 0 0 L 100 100 Z' }, x: 70, y: 80, width: 100, height: 100, fill: '#ff0' });
    const children = importDocument(editor.toJSON()).document.pages[0].children as any[];
    expect(children[0]).toMatchObject({ type: 'shape', width: 100, height: 100, geometry: { kind: 'ellipse' } });
    expect(children[1]).toMatchObject({ type: 'shape', width: 80, height: 70, geometry: { kind: 'polygon', sides: 3 } });
    expect(children[2]).toMatchObject({ type: 'shape', width: 100, height: 100, geometry: { kind: 'path', d: 'M 0 0 L 100 100 Z' } });
  });
});

describe('JSON 导入导出与导出阈值检测', () => {
  it('exportJSON 与 importJSON 完整往返，含 shape 与渐变背景', () => {
    const e1 = createEditor({ width: 800, height: 600 });
    e1.commands.updatePage({ background: { type: 'linear', angle: 90, stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: '#000' }] } });
    e1.commands.addRect({ id: 'r1', x: 10, y: 20, width: 100, height: 50, fill: '#f00' });
    e1.commands.addShape({ id: 's1', geometry: { kind: 'star', points: 5, innerRatio: 0.45 }, x: 50, y: 60, width: 120, height: 120, fill: '#0f0' });
    const json = e1.commands.exportJSON();
    expect(JSON.parse(json).schemaVersion).toBe('2.1.0');

    const e2 = createEditor();
    const res = e2.commands.importJSON(json);
    expect(res).toEqual({ pageCount: 1, elementCount: 2 });
    expect(e2.toJSON()).toEqual(e1.toJSON());
  });

  it('checkExportFeasibility 正确识别超限尺寸', () => {
    expect(checkExportFeasibility(1000, 1000, 2)).toMatchObject({ feasible: true, exportWidth: 2000, exportHeight: 2000 });
    expect(checkExportFeasibility(5000, 1000, 2)).toMatchObject({ feasible: false, reason: 'EXCEEDS_MAX_SIDE' });
  });
});

describe('组内与锁定元素的样式', () => {
  const grouped = () => {
    const e = setup([{ id: 'r', x: 0, y: 0 }, { id: 'r-locked', x: 200, y: 0 }]);
    e.commands.addText({ id: 't1', text: 'A' });
    e.commands.addText({ id: 't2', text: 'B', fontWeight: 'bold' });
    e.commands.updateElement('r-locked', { locked: true });
    e.select(['r', 'r-locked', 't1', 't2']);
    e.commands.groupSelection('g');
    e.select(['g']);
    const child = (id: string) => el(e, 'g').children.find((c: any) => c.id === id);
    return { e, child };
  };

  it('选中组时样式作用于组内未锁定的元素，只产生一条历史', () => {
    const { e, child } = grouped();
    const before = child('r-locked').fill;
    e.commands.setSelectionStyle({ fill: '#ff0000' });
    expect([child('r').fill, child('t1').fill, child('r-locked').fill]).toEqual(['#ff0000', '#ff0000', before]);
    e.commands.setSelectionStyle({ fill: '#00ff00' });
    e.commands.undo();
    expect(child('r').fill).not.toBe('#ff0000');
    expect(el(e, 'g').children).toHaveLength(4);
  });

  it('投影只设置在组上', () => {
    const { e, child } = grouped();
    const shadow = { offsetX: 1, offsetY: 1, blur: 2, color: '#000000' };
    e.commands.setSelectionStyle({ shadow });
    expect(el(e, 'g').shadow).toEqual(shadow);
    expect(child('r').shadow).toBeUndefined();
  });

  it('文字样式与切换包含组内文字', () => {
    const { e, child } = grouped();
    expect(e.commands.setTextStyle({ fontSize: 40 })).toBe(true);
    expect([child('t1').fontSize, child('t2').fontSize]).toEqual([40, 40]);
    e.commands.toggleTextStyle('bold');
    expect([child('t1').fontWeight, child('t2').fontWeight]).toEqual(['bold', 'bold']);
    e.commands.toggleTextStyle('bold');
    expect([child('t1').fontWeight, child('t2').fontWeight]).toEqual(['normal', 'normal']);
  });

  it('锁定的元素不改样式与透明度', () => {
    const e = setup([{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 0, y: 0 }]);
    e.commands.updateElement('b', { locked: true });
    e.select(['a', 'b']);
    e.commands.setSelectionStyle({ strokeWidth: 4 });
    e.commands.setSelectionOpacity(0.5);
    expect(el(e, 'a')).toMatchObject({ strokeWidth: 4, opacity: 0.5 });
    expect(el(e, 'b').strokeWidth).not.toBe(4);
    expect(el(e, 'b').opacity).toBe(1);
  });
});
