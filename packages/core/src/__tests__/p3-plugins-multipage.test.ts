import { describe, it, expect, vi } from 'vitest';
import {
  createEditor,
  createFabricEffectsPlugin,
  importDocument,
  type Renderer,
  type RendererInput,
} from '../headless';

function createStubRenderer(name: string): Renderer & { emitInput(input: RendererInput): void } {
  let listener: ((input: RendererInput) => void) | null = null;
  return {
    name,
    mount: vi.fn(),
    render: vi.fn(),
    applyChanges: vi.fn(),
    setSelection: vi.fn(),
    setViewport: vi.fn(),
    resize: vi.fn(),
    onInput: vi.fn(fn => {
      listener = fn;
      return () => {
        if (listener === fn) listener = null;
      };
    }),
    destroy: vi.fn(),
    emitInput(input: RendererInput) {
      listener?.(input);
    },
  };
}

describe('P3.1：通用编辑插件（组合/解组、锁定、图层排序、对齐、缩放）', () => {
  it('组合与解组保留相对坐标，图层排序与对齐生效', () => {
    const editor = createEditor({ width: 500, height: 400 });
    editor.commands.addRect({ id: 'r1', x: 50, y: 50, width: 100, height: 50 });
    editor.commands.addRect({ id: 'r2', x: 200, y: 150, width: 100, height: 50 });

    // 图层排序：r1 移到索引 1
    editor.commands.reorderElement('r1', 1);
    expect(editor.getState().document.pages[0].children.map(c => c.id)).toEqual(['r2', 'r1']);

    // 对齐：多选左对齐到 x = 50
    editor.select(['r1', 'r2']);
    editor.commands.alignSelection('left');
    expect(editor.getState().document.pages[0].children.find(c => c.id === 'r2')?.x).toBe(50);

    // 组合与解组
    const groupId = editor.commands.groupSelection('g1');
    expect(groupId).toBe('g1');
    expect(editor.getState().document.pages[0].children).toHaveLength(1);
    expect(editor.getState().document.pages[0].children[0].type).toBe('group');

    const restored = editor.commands.ungroupSelection();
    expect(restored.sort()).toEqual(['r1', 'r2']);
    expect(editor.getState().document.pages[0].children).toHaveLength(2);

    // 视口缩放
    editor.commands.setZoom(1.5);
    expect(editor.getState().session.viewport.zoom).toBe(1.5);
  });
});

describe('P3.2：统一多页时间线与切页清暂态', () => {
  it('多页增删移动与元素操作共用一条历史时间线，切页前自动清理预览', () => {
    const renderer = createStubRenderer('mock');
    const editor = createEditor({ renderer });
    editor.mount({} as HTMLElement);

    editor.commands.addPage({
      id: 'page-2',
      name: 'Page 2',
      width: 800,
      height: 600,
      background: '#eeeeee',
      children: [],
    });
    expect(editor.getState().document.pages.map(p => p.id)).toEqual(['page-1', 'page-2']);

    // 制造预览暂态后切页，应自动清理预览
    renderer.emitInput({ type: 'transform:start', ids: ['x'] });
    expect(editor.getState().preview.active).toBe(true);
    editor.commands.setActivePage('page-2');
    expect(editor.getState().preview.active).toBe(false);
    expect(editor.getState().session.activePageId).toBe('page-2');

    // 在 page-2 上编辑，然后连续 undo 回到只有 page-1（活动页自动安全回退到 page-1）
    editor.commands.addRect({ id: 'p2-r1', x: 10, y: 10 });
    expect(editor.getState().document.pages[1].children).toHaveLength(1);

    editor.commands.undo(); // 撤销 p2-r1
    expect(editor.getState().document.pages[1].children).toHaveLength(0);

    editor.commands.undo(); // 撤销 addPage('page-2')
    expect(editor.getState().document.pages.map(p => p.id)).toEqual(['page-1']);
    expect(editor.getState().session.activePageId).toBe('page-1');

    // 撤销后新编辑清空重做分支
    editor.commands.addRect({ id: 'new-r', x: 0, y: 0 });
    expect(editor.getState().history.canRedo).toBe(false);
  });
});

describe('P3.3 & P3.4：Text/Image 模型往返、Fabric 专用插件与不污染导出的辅助层', () => {
  it('Text（含局部样式）与 Image（含裁剪/滤镜）往返 v2 JSON 不丢字段', () => {
    const editor = createEditor({ width: 600, height: 400 });
    editor.commands.addFont({ fontFamily: 'PingFang SC' });
    editor.commands.addText({
      id: 't1',
      x: 20,
      y: 30,
      width: 200,
      text: 'Hello',
      fontFamily: 'PingFang SC',
      fontSize: 24,
      styles: [{ start: 0, end: 1, style: { fill: '#ff0000' } }],
    });
    editor.commands.addImage({ id: 'img1', src: 'https://example.com/a.png', x: 100, y: 100, width: 120, height: 80 });
    editor.commands.updateElement('img1', {
      crop: { x: 10, y: 20, width: 120, height: 80 },
      filters: [{ type: 'Blur', blur: 0.2 }],
    });

    const { document } = importDocument(editor.toJSON());
    expect(document.pages[0].children[0]).toMatchObject({
      id: 't1',
      type: 'text',
      fontFamily: 'PingFang SC',
      styles: [{ start: 0, end: 1, style: { fill: '#ff0000' } }],
    });
    expect(document.pages[0].children[1]).toMatchObject({
      id: 'img1',
      type: 'image',
      src: 'https://example.com/a.png',
      crop: { x: 10, y: 20, width: 120, height: 80 },
      filters: [{ type: 'Blur', blur: 0.2 }],
    });
  });

  it('Fabric 专用插件仅在 fabric renderer 下安装，且通过统一事务写入文档', () => {
    // 非 fabric 渲染器拒绝安装
    expect(() =>
      createEditor({
        renderer: createStubRenderer('canvas-2d'),
        plugins: [createFabricEffectsPlugin()],
      })
    ).toThrow(/requires renderer "fabric"/);

    // fabric 渲染器正常安装并写入文档
    const editor = createEditor({
      renderer: createStubRenderer('fabric'),
      plugins: [createFabricEffectsPlugin()],
    });
    editor.transaction(tx => {
      tx.addElement({
        id: 'img1',
        type: 'image',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        opacity: 1,
        visible: true,
        locked: false,
        src: 'https://example.com/a.png',
      });
    });

    editor.commands.applyImageCrop('img1', { x: 5, y: 5, width: 80, height: 80 });
    editor.commands.applyImageFilters('img1', [{ type: 'Grayscale' }]);
    const img = editor.getState().document.pages[0].children[0];
    expect(img).toMatchObject({
      crop: { x: 5, y: 5, width: 80, height: 80 },
      filters: [{ type: 'Grayscale' }],
    });
  });

  it('滤镜和蒙版作用于组内未锁定的图片，连续调整滤镜合并为一条历史', () => {
    const editor = createEditor({ renderer: createStubRenderer('fabric'), plugins: [createFabricEffectsPlugin()] });
    const { commands } = editor;
    for (const id of ['a', 'b', 'c']) commands.addImage({ id, src: `${id}.png` });
    commands.applyImageFilters('a', [{ type: 'Sepia' }, { type: 'Blur', blur: 0.1, extra: 1 }]);
    commands.updateElement('c', { locked: true });
    editor.select(['a', 'b', 'c']);
    commands.groupSelection('g');
    editor.select(['g']);
    const images = () => (editor.getState().document.pages[0].children[0] as { children: Array<Record<string, unknown>> }).children;
    const before = editor.toJSON();

    for (const blur of [0.2, 0.3, 0.4]) commands.setImageFilter({ type: 'Blur', blur });
    expect(images().map(el => el.filters)).toEqual([[{ type: 'Sepia' }, { type: 'Blur', blur: 0.4, extra: 1 }], [{ type: 'Blur', blur: 0.4 }], undefined]);
    commands.undo();
    expect(editor.toJSON()).toEqual(before);

    commands.setImageMask({ kind: 'ellipse' });
    expect(images().map(el => el.mask)).toEqual([{ kind: 'ellipse' }, { kind: 'ellipse' }, undefined]);
    commands.setImageMask(null);
    expect(editor.toJSON()).toEqual(before);
    commands.removeImageFilter('Blur');
    expect(images()[0].filters).toEqual([{ type: 'Sepia' }]);
  });

  it('更新 overlay 的一个字段时保留其他字段', () => {
    const editor = createEditor({ width: 800, height: 600 });
    editor.commands.setRulerColors({ background: '#111111' });
    editor.commands.setRulerVisible(true);
    editor.commands.addGuide({ id: 'g', axis: 'x', position: 10 });
    expect(editor.getState().session.overlay).toMatchObject({
      showRuler: true,
      rulerColors: { background: '#111111' },
      guides: [{ id: 'g' }],
    });
  });

  it('辅助参考线/标尺状态保存在 session.overlay，不污染导出 JSON', () => {
    const editor = createEditor();
    editor.commands.setRulerVisible(true);
    editor.commands.addGuide({ id: 'g1', axis: 'x', position: 120 });

    expect(editor.getState().session.overlay).toEqual({
      showRuler: true,
      snapEnabled: true,
      guides: [{ id: 'g1', axis: 'x', position: 120 }],
    });

    // 导出文档不含辅助参考线
    expect(editor.toJSON().pages[0].children).toHaveLength(0);
    expect(JSON.stringify(editor.toJSON())).not.toContain('g1');
  });
});
