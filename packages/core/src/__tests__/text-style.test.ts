import { describe, expect, it } from 'vitest';
import { applyTextStyle, createEditor, createTextElement, getElementBounds, getTextStyle, importDocument, isTextToggleOn, type TextElement } from '../headless';
import { resizeFromTopLeft } from '../models/geometry';
import { foldTextScale, fromFabricTextStyles, toFabricStyleList, toFabricTextStyles } from '../models/text';

const text = (extra: Partial<TextElement> = {}) => createTextElement({ id: 't', text: 'Hello World', ...extra });
const apply = (el: TextElement, ...args: Parameters<typeof applyTextStyle> extends [unknown, ...infer R] ? R : never) => ({ ...el, ...applyTextStyle(el, ...args) }) as TextElement;

describe('局部文字样式', () => {
  it('只改选中部分；相邻的相同样式合并，与整体一致时不留冗余', () => {
    let el = apply(text(), { fill: '#ff0000' }, { start: 0, end: 3 });
    el = apply(el, { fill: '#ff0000' }, { start: 3, end: 5 });
    expect(el.styles).toEqual([{ start: 0, end: 5, style: { fill: '#ff0000' } }]);
    expect(el.fill).toBe('#111827');

    el = apply(el, { fontWeight: 'bold' }, { start: 4, end: 7 });
    expect(el.styles).toEqual([
      { start: 0, end: 4, style: { fill: '#ff0000' } },
      { start: 4, end: 5, style: { fill: '#ff0000', fontWeight: 'bold' } },
      { start: 5, end: 7, style: { fontWeight: 'bold' } },
    ]);
    el = apply(el, { fontWeight: 'normal' }, { start: 4, end: 7 });
    el = apply(el, { fill: '#111827' }, { start: 0, end: 5 });
    expect(el.styles).toBeUndefined();
  });

  it('整体设置或选中全部文字时改整体，并清除同名的局部样式，保留其他局部样式', () => {
    const el = apply(text(), { fill: '#ff0000', underline: true }, { start: 0, end: 5 });
    for (const range of [null, { start: 3, end: 3 }, { start: 0, end: 11 }]) {
      const next = apply(el, { fill: '#00ff00' }, range);
      expect(next.fill).toBe('#00ff00');
      expect(next.styles).toEqual([{ start: 0, end: 5, style: { underline: true } }]);
    }
  });

  it('行高、字间距、对齐、自动换行即使有选区也作用于整体', () => {
    const el = apply(text(), { lineHeight: 1.5, charSpacing: 100, textAlign: 'center', splitByGrapheme: false }, { start: 0, end: 2 });
    expect(el).toMatchObject({ lineHeight: 1.5, charSpacing: 100, textAlign: 'center', splitByGrapheme: false });
    expect(el.styles).toBeUndefined();
  });

  it('没有变化返回 null；非法数值被忽略或限制', () => {
    expect(applyTextStyle(text(), { fontSize: 32 })).toBeNull();
    expect(applyTextStyle(text(), { fontSize: NaN })).toBeNull();
    expect(applyTextStyle(text(), { fontSize: -5 })).toMatchObject({ fontSize: 1 });
  });

  it('首次设置描边粗细时补默认颜色；关闭描边后粗细归零', () => {
    expect(apply(text(), { strokeWidth: 5 })).toMatchObject({ stroke: '#000000', strokeWidth: 5 });
    const el = apply(text(), { strokeWidth: 5 }, { start: 0, end: 2 });
    expect(el.styles).toEqual([{ start: 0, end: 2, style: { stroke: '#000000', strokeWidth: 5 } }]);
    const off = apply(el, { strokeWidth: 0 }, { start: 0, end: 2 });
    expect(off.styles).toEqual([{ start: 0, end: 2, style: { stroke: '#000000' } }]);
    expect(getTextStyle(off, { start: 0, end: 2 }).style.strokeWidth).toBe(0);
  });

  it('读取当前样式：反映选区内的值，并标出不一致的属性', () => {
    const el = apply(text(), { fontSize: 60, fontWeight: 'bold' }, { start: 0, end: 5 });
    expect(getTextStyle(el, { start: 1, end: 4 })).toMatchObject({ style: { fontSize: 60, fontWeight: 'bold' }, mixed: [] });
    expect(getTextStyle(el, { start: 7, end: 9 })).toMatchObject({ style: { fontSize: 32 }, mixed: [] });
    expect(getTextStyle(el).mixed).toEqual(['fontSize', 'fontWeight']);
    expect(isTextToggleOn(getTextStyle(el), 'bold')).toBe(false);
    expect(isTextToggleOn(getTextStyle(el, { start: 0, end: 5 }), 'bold')).toBe(true);
  });
});

describe('局部样式格式互转', () => {
  it('换行、emoji 按一个字计数，往返一致；不修改传入数据', () => {
    const content = 'ab\n👨‍👩‍👧c\n\nde';
    const ranges = [
      { start: 1, end: 4, style: { fill: '#f00' } },
      { start: 7, end: 9, style: { underline: true } },
    ];
    const map = toFabricTextStyles(ranges, content);
    expect(map).toEqual({ 0: { 1: { fill: '#f00' } }, 1: { 0: { fill: '#f00' } }, 3: { 0: { underline: true }, 1: { underline: true } } });
    expect(fromFabricTextStyles(map, content)).toEqual(ranges);
    // Fabric JSON 的数组格式不计换行符
    const list = toFabricStyleList(ranges, content);
    expect(list.map(r => [r.start, r.end])).toEqual([
      [1, 3],
      [4, 6],
    ]);
    expect(fromFabricTextStyles(list, content)).toEqual(ranges);
  });

  it('局部渐变、自动换行与描边经 v2 JSON 往返保持不变', () => {
    const editor = createEditor({ width: 500, height: 400 });
    editor.commands.addText({
      id: 't',
      text: 'Hi\nYou',
      x: 50,
      y: 60,
      width: 200,
      fontSize: 40,
      splitByGrapheme: true,
      stroke: '#ff0000',
      strokeWidth: 6,
      styles: [{ start: 3, end: 5, style: { fontSize: 60, fill: { type: 'linear', angle: 0, stops: [{ offset: 0, color: '#f00' }, { offset: 1, color: '#00f' }] } } }],
    });
    const el = importDocument(editor.toJSON()).document.pages[0].children[0] as TextElement;
    expect(el).toMatchObject({ x: 50, y: 60, width: 200, fontSize: 40, splitByGrapheme: true, stroke: '#ff0000', strokeWidth: 6 });
    expect(el.styles).toEqual([{ start: 3, end: 5, style: { fontSize: 60, fill: expect.objectContaining({ type: 'linear', stops: expect.any(Array) }) } }]);
  });
});

describe('文字几何', () => {
  it('等比缩放折算进字号（含局部字号），非等比缩放保留 scale；描边粗细保持文档像素不折算', () => {
    const el = text({
      width: 200, height: 40, stroke: '#000000', strokeWidth: 6,
      styles: [{ start: 0, end: 2, style: { fontSize: 50, strokeWidth: 4, fill: '#f00' } }],
    });
    expect(foldTextScale(el, 1.5, 1.5)).toEqual({
      width: 300, height: 60, scaleX: 1, scaleY: 1, fontSize: 48, styles: [{ start: 0, end: 2, style: { fontSize: 75, strokeWidth: 4, fill: '#f00' } }],
    });
    expect(foldTextScale(el, 2, 1)).toEqual({ width: 200, height: 40, scaleX: 2, scaleY: 1 });
  });

  it('旋转后改变高度，左上角位置不变', () => {
    const el = text({ x: 100, y: 100, width: 200, height: 40, rotation: 90 });
    const before = getElementBounds(el);
    const after = getElementBounds({ ...el, ...resizeFromTopLeft(el, 200, 100) });
    // 旋转 90° 后，元素左上角对应包围盒右上角
    expect(after.maxX).toBeCloseTo(before.maxX, 3);
    expect(after.minY).toBeCloseTo(before.minY, 3);
  });
});

describe('文字命令（无渲染器）', () => {
  const setup = () => {
    const editor = createEditor();
    editor.commands.addText({ id: 'a', text: 'Hello' });
    editor.commands.addText({ id: 'b', text: 'World', fontWeight: 'bold' });
    editor.commands.addRect({ id: 'r' });
    return editor;
  };
  const get = (editor: ReturnType<typeof setup>, id: string) => editor.getState().document.pages[0].children.find(el => el.id === id) as TextElement;

  it('多选时统一修改全部文字并跳过其他元素，一次撤销', () => {
    const editor = setup();
    editor.select(['a', 'b', 'r']);
    editor.commands.toggleTextStyle('bold');
    expect([get(editor, 'a').fontWeight, get(editor, 'b').fontWeight]).toEqual(['bold', 'bold']);
    editor.commands.toggleTextStyle('bold');
    expect([get(editor, 'a').fontWeight, get(editor, 'b').fontWeight]).toEqual(['normal', 'normal']);
    editor.commands.setTextStyle({ lineHeight: 2 });
    editor.commands.undo();
    expect(get(editor, 'a').lineHeight).toBe(1.2);
    editor.select(['r']);
    expect(editor.commands.setTextStyle({ fontSize: 9 })).toBe(false);
    expect(editor.commands.startTextEditing()).toBe(false);
  });

  it('通用样式命令修改文字颜色时同样清除局部颜色', () => {
    const editor = setup();
    editor.commands.updateElement('a', { styles: [{ start: 0, end: 2, style: { fill: '#f00' } }] });
    editor.select(['a', 'r']);
    editor.commands.setSelectionStyle({ fill: '#00f', shadow: { color: '#000', blur: 1, offsetX: 1, offsetY: 1 } });
    expect(get(editor, 'a')).toMatchObject({ fill: '#00f', shadow: { blur: 1 } });
    expect(get(editor, 'a').styles).toBeUndefined();
  });

  it('解组时把组的等比缩放折算进字号', () => {
    const editor = setup();
    editor.select(['a', 'b']);
    editor.commands.groupSelection();
    const group = editor.getState().document.pages[0].children.find(el => el.type === 'group')!;
    editor.commands.updateElement(group.id, { scaleX: 2, scaleY: 2 });
    editor.select([group.id]);
    editor.commands.ungroupSelection();
    expect(get(editor, 'a')).toMatchObject({ fontSize: 64, width: 480, scaleX: 1, scaleY: 1 });
  });
});
