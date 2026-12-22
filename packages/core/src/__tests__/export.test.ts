import { describe, expect, it } from 'vitest';
import {
  createEditor,
  exportLegacyDocument,
  importDocument,
  inspectPageExport,
  resolveExportDimensions,
  scaleCropForOriginal,
} from '../headless';

describe('导出尺寸、预算与清晰度诊断', () => {
  it('物理尺寸与 DPI 正确换算为导出像素', () => {
    const page = { width: 600, height: 900 };
    // 60 × 90 cm @ 150 DPI -> 3543 × 5315 px
    const cm = resolveExportDimensions(page, { size: { width: 60, height: 90, unit: 'cm', dpi: 150 } });
    expect(cm.width).toBe(3543);
    expect(cm.height).toBe(5315);
    expect(cm.dpi).toBe(150);

    // 254 mm = 10 in @ 300 DPI -> 3000 px
    const mm = resolveExportDimensions(page, { size: { width: 254, height: 254, unit: 'mm', dpi: 300 } });
    // 页面比例 2:3，在 3000 × 3000 范围内等比缩放
    expect(mm).toMatchObject({ width: 2000, height: 3000 });
  });

  it('按单边与总像素面积分别判断预算，长条形设计不会误报', () => {
    const banner = { id: 'p1', width: 12000, height: 1000, background: '#fff', children: [] };
    // 12000 × 1000 = 12M 像素，未超单边和 64M 面积
    const ok = inspectPageExport(banner);
    expect(ok.feasible).toBe(true);
    expect(ok.estimatedMemoryBytes).toBe(12000 * 1000 * 4);

    // 9000 × 9000 = 81M > 64M -> EXCEEDS_MAX_AREA
    const square = { id: 'p2', width: 9000, height: 9000, background: '#fff', children: [] };
    expect(inspectPageExport(square, { format: 'jpeg' })).toMatchObject({ strategy: 'direct', feasible: false, reason: 'EXCEEDS_MAX_AREA' });

    // 40000 × 500 -> EXCEEDS_MAX_SIDE
    const tooWide = { id: 'p3', width: 40000, height: 500, background: '#fff', children: [] };
    expect(inspectPageExport(tooWide, { format: 'jpeg' })).toMatchObject({ feasible: false, reason: 'EXCEEDS_MAX_SIDE' });
  });

  it('PNG 超出预算时自动分条，内存不随总高度增长；其他格式不能强制分条', () => {
    const page = (width: number, height: number) => ({ id: 'p', width, height, background: '#fff', children: [] });
    const large = inspectPageExport(page(10000, 10000));
    expect(large).toMatchObject({ strategy: 'tiled', feasible: true });
    expect(large.reason).toBeUndefined();
    expect(large.estimatedMemoryBytes).toBeLessThan(100_000_000);
    expect(inspectPageExport(page(10000, 50000)).estimatedMemoryBytes).toBe(large.estimatedMemoryBytes);
    expect(inspectPageExport(page(100, 100))).toMatchObject({ strategy: 'direct', feasible: true });
    expect(inspectPageExport(page(100, 100), { maxArea: 5000 }).strategy).toBe('tiled');
    expect(inspectPageExport(page(10000, 10000), { strategy: 'direct' })).toMatchObject({ strategy: 'direct', feasible: false });
    expect(() => inspectPageExport(page(100, 100), { format: 'jpeg', strategy: 'tiled' })).toThrow('仅支持 PNG');
  });

  it('检测低分辨率图片（含组合内），并忽略隐藏图片', () => {
    const editor = createEditor({ width: 1000, height: 1000 });
    editor.commands.addImage({ id: 'low', src: 'low.png', x: 0, y: 0, width: 500, height: 500 });
    editor.commands.addImage({ id: 'high', src: 'preview.png', originalSrc: 'high.png', x: 0, y: 0, width: 500, height: 500 });
    editor.commands.addImage({ id: 'hidden', src: 'low.png', x: 0, y: 0, width: 500, height: 500 });
    editor.commands.updateElement('hidden', { visible: false });

    const page = editor.getState().document.pages[0];
    const sizes: Record<string, { width: number; height: number }> = {
      'low.png': { width: 400, height: 400 },
      'preview.png': { width: 400, height: 400 },
      'high.png': { width: 3000, height: 3000 },
    };
    // 导出目标 2000×2000 @ 300 DPI：500px 图占 1000px 目标
    // low.png: 400/1000 * 300 = 120 DPI < 150；high.png 用 originalSrc: 3000/1000 * 300 = 900 DPI >= 150
    const report = inspectPageExport(page, {
      multiplier: 2,
      dpi: 300,
      getImageSize: src => sizes[src] ?? null,
    });
    expect(report.lowResolutionImages).toHaveLength(1);
    expect(report.lowResolutionImages[0]).toMatchObject({ id: 'low', effectiveDpi: 120 });
  });

  it('原图未加载时不用预览图代替判断；有裁剪时只计算裁剪框内的原图像素', () => {
    const editor = createEditor({ width: 1000, height: 1000 });
    editor.commands.addImage({ id: 'a', src: 'preview.png', originalSrc: 'full.png', x: 0, y: 0, width: 500, height: 500 });
    editor.commands.updateElement('a', { crop: { x: 0, y: 0, width: 100, height: 100 } });
    const page = editor.getState().document.pages[0];
    const inspect = (sizes: Record<string, number>) =>
      inspectPageExport(page, { dpi: 300, getImageSize: src => (sizes[src] ? { width: sizes[src], height: sizes[src] } : null) });
    expect(inspect({ 'preview.png': 400 })).toMatchObject({ lowResolutionImages: [], unverifiedImages: ['a'] });
    // 裁剪框占预览图 1/4 → 原图 200px，铺满 500px：200 / 500 * 300 = 120 DPI
    expect(inspect({ 'preview.png': 400, 'full.png': 800 })).toMatchObject({ lowResolutionImages: [{ id: 'a', effectiveDpi: 120 }], unverifiedImages: [] });
  });

  it('scaleCropForOriginal 按预览图与原图比例换算裁剪框', () => {
    expect(
      scaleCropForOriginal({ x: 10, y: 20, width: 100, height: 50 }, { width: 200, height: 100 }, { width: 1000, height: 500 })
    ).toEqual({ x: 50, y: 100, width: 500, height: 250 });
  });

  it('originalSrc 在旧格式往返中保留', () => {
    const editor = createEditor({ width: 500, height: 500 });
    editor.commands.addImage({ id: 'img1', src: 'preview.jpg', originalSrc: 'full.jpg', x: 10, y: 20, width: 100, height: 80 });
    const back = importDocument(exportLegacyDocument(editor.getState().document)).document.pages[0].children[0] as any;
    expect(back).toMatchObject({ type: 'image', src: 'preview.jpg', originalSrc: 'full.jpg' });
  });
});
