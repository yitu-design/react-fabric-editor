import { describe, expect, it } from 'vitest';
import {
  gradientToFabricOptions,
  normalizePaint,
  paintHasAlpha,
  parseColorAlpha,
  toLegacyPaint,
} from '../models/paint';
import { exportLegacyDocument, importDocument } from '../models/legacy-converter';
import { createEditor, type GradientPaint } from '../headless';

const linear = (angle = 0): GradientPaint => ({
  type: 'linear',
  angle,
  stops: [
    { offset: 0, color: '#ff0000' },
    { offset: 1, color: 'rgba(0, 0, 255, 0.5)' },
  ],
});

describe('颜色透明度解析', () => {
  it.each([
    ['transparent', 0],
    ['#f00', 1],
    ['#f008', 8 / 15],
    ['#ff0000', 1],
    ['#ff000080', 128 / 255],
    ['rgb(255, 0, 0)', 1],
    ['rgba(255, 0, 0, 0.25)', 0.25],
    ['rgba(255 0 0 / 50%)', 0.5],
    ['red', 1],
  ] as const)('%s -> %s', (color, expected) => {
    expect(parseColorAlpha(color)).toBeCloseTo(expected, 5);
  });

  it('坐包含透明成分的填充', () => {
    expect(paintHasAlpha('#ffffff')).toBe(false);
    expect(paintHasAlpha('transparent')).toBe(true);
    expect(paintHasAlpha('rgba(0,0,0,0.5)')).toBe(true);
    expect(paintHasAlpha(linear())).toBe(true);
    expect(paintHasAlpha({ type: 'linear', stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: '#000' }] })).toBe(false);
  });
});

describe('渐变归一化与换算', () => {
  it('停靠点偏移被约束并排序，单点自动补齐', () => {
    expect(normalizePaint({ type: 'linear', angle: -90, stops: [{ offset: 2, color: '#000' }, { offset: -1, color: '#fff' }] })).toEqual({
      type: 'linear',
      angle: 270,
      stops: [
        { offset: 0, color: '#fff' },
        { offset: 1, color: '#000' },
      ],
    });
    expect(normalizePaint({ type: 'radial', stops: [{ offset: 0.2, color: '#123456' }] })).toMatchObject({
      stops: [
        { offset: 0.2, color: '#123456' },
        { offset: 1, color: '#123456' },
      ],
    });
    expect(normalizePaint('nonsense-object', '#111111')).toBe('nonsense-object');
    expect(normalizePaint({ foo: 1 }, '#111111')).toBe('#111111');
  });

  it('线性角度换算为百分比方向向量', () => {
    expect(gradientToFabricOptions(linear(0))).toMatchObject({ coords: { x1: 0, y1: 0.5, x2: 1, y2: 0.5 } });
    expect(gradientToFabricOptions(linear(90))).toMatchObject({ coords: { x1: 0.5, y1: 0, x2: 0.5, y2: 1 } });
    expect(gradientToFabricOptions(linear(180))).toMatchObject({ coords: { x1: 1, y1: 0.5, x2: 0, y2: 0.5 } });
  });

  it('径向渐变以中心为原点', () => {
    expect(gradientToFabricOptions({ type: 'radial', stops: linear().stops })).toMatchObject({
      type: 'radial',
      coords: { x1: 0.5, y1: 0.5, r1: 0, x2: 0.5, y2: 0.5, r2: 0.5 },
    });
  });

  it('Fabric 序列化渐变可反向归一化（角度与停靠点保持）', () => {
    expect(normalizePaint(gradientToFabricOptions(linear(90)))).toEqual(linear(90));
    expect(normalizePaint(gradientToFabricOptions({ type: 'radial', stops: linear().stops }))).toMatchObject({
      type: 'radial',
      stops: linear().stops,
    });
  });
});

describe('旧格式往返', () => {
  it('渐变背景与矩形填充导出为 Fabric 对象格式，导入后保持模型渐变', () => {
    const editor = createEditor({ width: 720, height: 480 });
    editor.commands.updatePage({ background: linear(90) });
    editor.commands.addRect({ id: 'r1', x: 0, y: 0, width: 10, height: 10, fill: { type: 'radial', stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: '#000' }] } });
    const legacy = editor.toLegacyJSON();
    const page = legacy.pages[0] as any;
    expect(page.background).toMatchObject({ gradientUnits: 'percentage', coords: { x1: 0.5, y1: 0 } });
    expect(page.objects[0].fill).toMatchObject({ type: 'linear' });
    expect(page.objects[1].fill).toMatchObject({ type: 'radial' });

    const { document } = importDocument(legacy);
    expect(document.pages[0].background).toEqual(linear(90));
    expect((document.pages[0].children[0] as any).fill).toMatchObject({ type: 'radial' });
  });

  it('纯色与透明字符串原样往返', () => {
    expect(toLegacyPaint('rgba(1,2,3,0.4)')).toBe('rgba(1,2,3,0.4)');
    const legacy = exportLegacyDocument(createEditor({ background: 'transparent' }).toJSON());
    expect((legacy.pages[0].objects[0] as any).fill).toBe('transparent');
    expect(importDocument(legacy).document.pages[0].background).toBe('transparent');
  });
});
