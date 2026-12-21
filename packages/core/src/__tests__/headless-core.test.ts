import { describe, it, expect, vi } from 'vitest';
import {
  SCHEMA_VERSION,
  UnsupportedSchemaVersionError,
  createEditor,
  createRectElement,
  definePlugin,
  exportLegacyDocument,
  importDocument,
  normalizeAngle,
  type ChangeSet,
  type Renderer,
  type RendererInput,
} from '../headless';

function createTestRenderer(name = 'test-renderer') {
  let inputListener: ((input: RendererInput) => void) | null = null;
  const renderedPages: any[] = [];
  const appliedChanges: ChangeSet[] = [];
  const selections: Array<readonly string[]> = [];

  const renderer: Renderer = {
    name,
    mount: vi.fn(),
    render: vi.fn(page => {
      renderedPages.push(page);
    }),
    applyChanges: vi.fn(cs => {
      appliedChanges.push(cs);
    }),
    setSelection: vi.fn(ids => {
      selections.push(ids);
    }),
    setViewport: vi.fn(),
    resize: vi.fn(),
    onInput: vi.fn(listener => {
      inputListener = listener;
      return () => {
        if (inputListener === listener) inputListener = null;
      };
    }),
    destroy: vi.fn(),
  };

  return {
    renderer,
    renderedPages,
    appliedChanges,
    selections,
    emitInput(input: RendererInput) {
      inputListener?.(input);
    },
  };
}

describe('P1.1 & P1.2：数据协议与旧格式双向转换', () => {
  it('normalizeAngle 规范化到 [0, 360)', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(-90)).toBe(270);
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(450)).toBe(90);
  });

  it('旧多页 JSON（含 workarea 与未知元素）双向转换不丢数据且不修改原入参', () => {
    const legacy = {
      width: 800,
      height: 600,
      fonts: [{ fontFamily: 'Inter' }],
      activePageId: 'p1',
      unit: 'px',
      dpi: 72,
      custom: { tag: 'v1' },
      pages: [
        {
          id: 'p1',
          name: '首页',
          width: 800,
          height: 600,
          background: '#f0f0f0',
          objects: [
            { id: 'workarea', type: 'rect', left: 0, top: 0, width: 800, height: 600, fill: '#f0f0f0' },
            { id: 'r1', type: 'rect', left: 10, top: 20, width: 100, height: 50, angle: -90, fill: '#ff0000' },
            { id: 't1', type: 'textbox', left: 30, top: 40, width: 200, height: 40, text: 'Hello', fontFamily: 'Inter' },
          ],
        },
      ],
    };
    const before = JSON.stringify(legacy);

    const { document, activePageId } = importDocument(legacy);
    expect(JSON.stringify(legacy)).toBe(before);
    expect(document.schemaVersion).toBe(SCHEMA_VERSION);
    expect(activePageId).toBe('p1');
    expect(document.pages[0].width).toBe(800);
    expect(document.pages[0].background).toBe('#f0f0f0');
    expect(document.pages[0].children).toHaveLength(2);
    expect(document.pages[0].children[0]).toMatchObject({ id: 'r1', type: 'rect', rotation: 270 });
    expect(document.pages[0].children[1]).toMatchObject({ id: 't1', type: 'unknown', originalType: 'textbox' });

    const back = exportLegacyDocument(document, activePageId);
    expect(back.pages[0].objects[0]).toMatchObject({ id: 'workarea', width: 800, height: 600, fill: '#f0f0f0' });
    expect(back.pages[0].objects[1]).toMatchObject({ id: 'r1', type: 'rect', angle: 270 });
    expect(back.pages[0].objects[2]).toMatchObject({ id: 't1', type: 'textbox', text: 'Hello', fontFamily: 'Inter' });
  });

  it('不支持的 schemaVersion 明确抛错，且不修改当前文档', () => {
    const editor = createEditor({ width: 500, height: 500 });
    const prevRevision = editor.getState().revision;

    expect(() =>
      editor.loadDocument({
        schemaVersion: '99.0.0',
        pages: [],
        fonts: [],
      })
    ).toThrow(UnsupportedSchemaVersionError);

    expect(editor.getState().revision).toBe(prevRevision);
    expect(editor.getState().document.pages[0].width).toBe(500);
  });
});

describe('P1.3 & P1.4：统一读写、原子事务、插件运行时与最小历史', () => {
  it('快照引用稳定、选择器精准触发、取消订阅后不再回调', () => {
    const editor = createEditor();
    const s1 = editor.getState();
    const onSelection = vi.fn();
    const off = editor.subscribe(s => s.session.selectionIds, onSelection);

    // 仅改文档不改选区，选区订阅不触发
    editor.commands.addRect({ id: 'r1', x: 10, y: 20 });
    expect(onSelection).not.toHaveBeenCalled();
    expect(editor.getState()).not.toBe(s1);

    editor.select(['r1']);
    expect(onSelection).toHaveBeenCalledTimes(1);
    expect(onSelection).toHaveBeenLastCalledWith(['r1'], []);

    // 相同选区不重复触发
    editor.select(['r1']);
    expect(onSelection).toHaveBeenCalledTimes(1);

    off();
    editor.select([]);
    expect(onSelection).toHaveBeenCalledTimes(1);
  });

  it('事务批量修改只提交一次，中途抛错自动回滚', () => {
    const editor = createEditor();
    const onDocChanged = vi.fn();
    editor.on('document:changed', onDocChanged);

    editor.transaction(tx => {
      tx.addElement(createRectElement({ id: 'r1', x: 10 }));
      tx.addElement(createRectElement({ id: 'r2', x: 20 }));
    });
    expect(onDocChanged).toHaveBeenCalledTimes(1);
    expect(editor.getState().revision).toBe(1);
    expect(editor.getState().document.pages[0].children).toHaveLength(2);

    // 中途抛错：r1 的修改必须回滚
    expect(() => {
      editor.transaction(tx => {
        tx.updateElement('r1', { x: 999 });
        tx.updateElement('not-exist', { x: 1 });
      });
    }).toThrow();

    expect(editor.getState().revision).toBe(1);
    expect(editor.getState().document.pages[0].children[0].x).toBe(10);
  });

  it('历史插件支持 undo/redo；关闭历史插件时文档更新与通知照常工作', () => {
    const editor = createEditor();
    expect(editor.getState().history).toEqual({ canUndo: false, canRedo: false });

    editor.commands.addRect({ id: 'r1', x: 0 });
    editor.commands.updateElement('r1', { x: 100 });
    expect(editor.getState().history).toEqual({ canUndo: true, canRedo: false });

    editor.commands.undo();
    expect(editor.getState().document.pages[0].children[0].x).toBe(0);
    expect(editor.getState().history).toEqual({ canUndo: true, canRedo: true });

    editor.commands.redo();
    expect(editor.getState().document.pages[0].children[0].x).toBe(100);

    // 关闭默认插件（不含历史）
    const noHistory = createEditor({ defaultPlugins: false });
    const onChanged = vi.fn();
    noHistory.on('document:changed', onChanged);
    noHistory.commands.addRect({ id: 'r1', x: 50 });
    expect(onChanged).toHaveBeenCalledTimes(1);
    expect(noHistory.getState().document.pages[0].children[0].x).toBe(50);
    expect(() => noHistory.commands.undo()).toThrow(/not registered/);
  });

  it('插件管理器校验依赖、循环依赖、重名、命令冲突、Renderer 匹配及逆序卸载', async () => {
    const order: string[] = [];

    const pA = definePlugin({
      name: 'plugin-a',
      setup() {
        order.push('install:a');
        return () => order.push('destroy:a');
      },
    });
    const pB = definePlugin({
      name: 'plugin-b',
      dependencies: ['plugin-a'],
      setup() {
        order.push('install:b');
        return () => order.push('destroy:b');
      },
    });

    // 故意反序传入，拓扑排序应先装 a 再装 b，销毁先 b 后 a
    const editor = createEditor({ defaultPlugins: false, plugins: [pB, pA] });
    expect(order).toEqual(['install:a', 'install:b']);
    await editor.destroy();
    expect(order).toEqual(['install:a', 'install:b', 'destroy:b', 'destroy:a']);

    // 缺失依赖
    expect(() =>
      createEditor({
        defaultPlugins: false,
        plugins: [definePlugin({ name: 'x', dependencies: ['missing'], setup() {} })],
      })
    ).toThrow(/missing/);

    // 循环依赖
    expect(() =>
      createEditor({
        defaultPlugins: false,
        plugins: [
          definePlugin({ name: 'c1', dependencies: ['c2'], setup() {} }),
          definePlugin({ name: 'c2', dependencies: ['c1'], setup() {} }),
        ],
      })
    ).toThrow(/Circular/);

    // 命令冲突
    expect(() =>
      createEditor({
        defaultPlugins: false,
        plugins: [
          definePlugin({
            name: 'dup-cmd',
            setup(ctx) {
              ctx.registerCommand('addRect', () => {});
            },
          }),
        ],
      })
    ).toThrow(/Duplicate command/);

    // Renderer 名称不匹配
    expect(() =>
      createEditor({
        defaultPlugins: false,
        plugins: [definePlugin({ name: 'fabric-only', renderer: 'fabric', setup() {} })],
      })
    ).toThrow(/requires renderer "fabric"/);
  });
});

describe('P1.5：Renderer 注入与多实例隔离', () => {
  it('注入自定义 Renderer 完成挂载、增量更新、输入预览/提交与销毁，双实例互不干扰', async () => {
    const r1 = createTestRenderer('mock-1');
    const r2 = createTestRenderer('mock-2');

    const e1 = createEditor({ renderer: r1.renderer });
    const e2 = createEditor({ renderer: r2.renderer });

    const unmount1 = e1.mount({} as HTMLElement);
    e2.mount({} as HTMLElement);

    e1.commands.addRect({ id: 'rect-1', x: 0, y: 0 });
    expect(r1.appliedChanges).toHaveLength(1);
    expect(r2.appliedChanges).toHaveLength(0);
    expect(e2.getState().document.pages[0].children).toHaveLength(0);

    // 模拟预览 → 提交
    r1.emitInput({ type: 'transform:preview', updates: [{ id: 'rect-1', x: 50 }] });
    expect(e1.getState().preview.active).toBe(true);
    expect(e1.getState().document.pages[0].children[0].x).toBe(0);

    r1.emitInput({ type: 'transform:commit', updates: [{ id: 'rect-1', x: 80 }] });
    expect(e1.getState().preview.active).toBe(false);
    expect(e1.getState().document.pages[0].children[0].x).toBe(80);

    unmount1();
    await e1.destroy();
    expect(r1.renderer.destroy).toHaveBeenCalledTimes(1);
    expect(r2.renderer.destroy).not.toHaveBeenCalled();
  });
});
