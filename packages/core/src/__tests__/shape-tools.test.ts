import { describe, expect, it } from 'vitest';
import { createEditor, exportLegacyDocument, getDrawBox, getLineEndpoints, getLineGeometry, importDocument } from '../headless';
import { getStarInnerRatio, getStarPoints, movePathToOrigin } from '../models/shapes';

const setup = () => {
  const editor = createEditor({ width: 800, height: 600 });
  const children = () => editor.getState().document.pages[0].children as any[];
  return { editor, children };
};

describe('图形参数与直线', () => {
  it('updateShapeGeometry 只改具有该参数的未锁定图形，限制范围并合并历史', () => {
    const { editor, children } = setup();
    editor.commands.addShape({ id: 'p', geometry: { kind: 'polygon', sides: 5 } });
    editor.commands.addShape({ id: 's', geometry: { kind: 'star', points: 5, innerRatio: 0.4 } });
    editor.commands.addShape({ id: 'locked', geometry: { kind: 'polygon', sides: 5 }, locked: true });
    editor.commands.selectAll();
    for (const sides of [6, 7, 99]) editor.commands.updateShapeGeometry({ sides });
    expect(children().map(el => el.geometry)).toEqual([
      { kind: 'polygon', sides: 20 },
      { kind: 'star', points: 5, innerRatio: 0.4 },
      { kind: 'polygon', sides: 5 },
    ]);
    editor.commands.undo();
    expect(children()[0].geometry.sides).toBe(5);

    const { revision } = editor.getState();
    editor.commands.updateShapeGeometry({ sides: 5 });
    editor.commands.updateShapeGeometry({ innerRatio: Number.NaN });
    expect(editor.getState().revision).toBe(revision);
  });

  it('端点与几何互相换算，水平翻转时起点终点不对调', () => {
    for (const flipX of [false, true]) {
      const start = { x: 30, y: 200 };
      const end = { x: 180, y: 40 };
      const points = getLineEndpoints({ ...getLineGeometry(start, end, flipX), flipX });
      expect(points.start.x).toBeCloseTo(start.x, 2);
      expect(points.start.y).toBeCloseTo(start.y, 2);
      expect(points.end.x).toBeCloseTo(end.x, 2);
      expect(points.end.y).toBeCloseTo(end.y, 2);
    }
  });

  it('直线样式：渐变取首色，忽略填充与圆角；端点可交换', () => {
    const { editor, children } = setup();
    editor.commands.addLine({ id: 'l', start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, endMarker: 'arrow' });
    editor.select(['l']);
    editor.commands.setSelectionStyle({ fill: '#f00', cornerRadius: 8, strokeCap: 'round', stroke: { type: 'linear', stops: [{ offset: 0, color: '#00ff00' }, { offset: 1, color: '#000' }] } });
    expect(children()[0]).toMatchObject({ stroke: '#00ff00', strokeCap: 'round', height: 0 });
    expect(children()[0]).not.toHaveProperty('fill');
    expect(children()[0]).not.toHaveProperty('rx');
    editor.commands.swapLineMarkers();
    expect(children()[0]).toMatchObject({ startMarker: 'arrow', endMarker: 'none' });
  });

  it('直线、线头与拐角在旧格式中往返；旧版斜线按两端点导入', () => {
    const { editor } = setup();
    editor.commands.addLine({ id: 'l', start: { x: 40, y: 50 }, end: { x: 140, y: 170 }, strokeWidth: 6, strokeCap: 'round', startMarker: 'circle' });
    editor.commands.addRect({ id: 'r', x: 10, y: 10, width: 50, height: 50, stroke: '#000', strokeWidth: 4, strokeJoin: 'bevel' });
    const [line, rect] = importDocument(exportLegacyDocument(editor.getState().document)).document.pages[0].children as any[];
    expect(line).toMatchObject({ type: 'line', strokeWidth: 6, strokeCap: 'round', startMarker: 'circle' });
    expect(getLineEndpoints(line).start.x).toBeCloseTo(40, 2);
    expect(getLineEndpoints(line).end.y).toBeCloseTo(170, 2);
    expect(rect).toMatchObject({ x: 10, y: 10, width: 50, strokeJoin: 'bevel' });

    // 左下 → 右上的斜线，缩放 2 倍
    const legacy = { objects: [
      { id: 'workarea', type: 'rect', width: 500, height: 500 },
      { id: 'd', type: 'Line', originX: 'left', originY: 'top', left: 100, top: 100, width: 50, height: 30, x1: -25, y1: 15, x2: 25, y2: -15, scaleX: 2, scaleY: 2, strokeWidth: 0, stroke: '#000' },
    ] };
    const points = getLineEndpoints(importDocument(legacy).document.pages[0].children[0] as any);
    expect(points.start.x).toBeCloseTo(100, 2);
    expect(points.start.y).toBeCloseTo(160, 2);
    expect(points.end.x).toBeCloseTo(200, 2);
    expect(points.end.y).toBeCloseTo(100, 2);
  });
});

describe('绘制与路径几何', () => {
  it('getDrawBox 支持四个方向、锁定比例与从中心展开', () => {
    const start = { x: 100, y: 100 };
    expect(getDrawBox(start, { x: 60, y: 130 })).toEqual({ x: 60, y: 100, width: 40, height: 30 });
    expect(getDrawBox(start, { x: 60, y: 90 }, { aspect: 2 })).toEqual({ x: 60, y: 80, width: 40, height: 20 });
    expect(getDrawBox(start, { x: 120, y: 110 }, { fromCenter: true })).toEqual({ x: 80, y: 90, width: 40, height: 20 });
  });

  it('getStarInnerRatio 是 getStarPoints 的逆运算', () => {
    for (const points of [3, 5, 8]) {
      for (const ratio of [0.2, 0.5, 0.8]) {
        expect(getStarInnerRatio(points, 200, 120, getStarPoints(points, ratio, 200, 120)[1])).toBeCloseTo(ratio, 1);
      }
    }
  });

  it('movePathToOrigin 按曲线真实范围平移，遇到不支持的命令原样返回', () => {
    // 曲线最高点为 y = 25，而不是控制点的 0
    expect(movePathToOrigin([['M', 10, 100], ['C', 10, 0, 110, 0, 110, 100], ['Z']])).toEqual([
      ['M', 0, 75],
      ['C', 0, -25, 100, -25, 100, 75],
      ['Z'],
    ]);
    const relative = [['M', 10, 10], ['l', 5, 5]] as any;
    expect(movePathToOrigin(relative)).toEqual(relative);
  });

  it('setImageMask 设置、替换、移除图片蒙版，忽略锁定图片，并在旧格式往返中保留', () => {
    const editor = createEditor({ width: 600, height: 400 });
    editor.commands.addImage({ id: 'img1', src: 'a.png', x: 10, y: 20, width: 200, height: 200 });
    editor.commands.addImage({ id: 'img2', src: 'b.png', x: 250, y: 20, width: 100, height: 100 });
    editor.commands.updateElement('img2', { locked: true });
    editor.select(['img1', 'img2']);

    editor.commands.setImageMask({ kind: 'ellipse' });
    const get = (id: string) => editor.getState().document.pages[0].children.find(el => el.id === id) as any;
    expect(get('img1').mask).toEqual({ kind: 'ellipse' });
    expect(get('img2').mask).toBeUndefined();

    // 旧格式同时写出 clipPath，旧编辑器能显示蒙版；往返仍保留 mask
    const legacy = exportLegacyDocument(editor.getState().document);
    const exported = legacy.pages[0].objects.find((obj: any) => obj.id === 'img1') as any;
    expect(exported.ydesignMask).toEqual({ kind: 'ellipse' });
    expect(exported.clipPath).toMatchObject({ type: 'ellipse', rx: 100, ry: 100, originX: 'center', originY: 'center' });
    const back = importDocument(legacy).document.pages[0].children[0] as any;
    expect(back.mask).toEqual({ kind: 'ellipse' });

    // 只有 clipPath、没有 ydesignMask 的旧文件也能还原蒙版
    const clipOnly = structuredClone(legacy);
    const clipImage = clipOnly.pages[0].objects.find((obj: any) => obj.id === 'img1') as any;
    delete clipImage.ydesignMask;
    delete clipImage.clipPath.ydesignGeometry;
    expect((importDocument(clipOnly).document.pages[0].children[0] as any).mask).toEqual({ kind: 'ellipse' });

    editor.commands.setImageMask({ kind: 'star', points: 5, innerRatio: 0.45 });
    expect(get('img1').mask).toEqual({ kind: 'star', points: 5, innerRatio: 0.45 });

    editor.commands.setImageMask(null);
    expect(get('img1').mask).toBeUndefined();

    editor.commands.undo();
    expect(get('img1').mask).toEqual({ kind: 'star', points: 5, innerRatio: 0.45 });
  });
});
