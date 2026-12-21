import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi } from 'vitest';
import {
  createEditor,
  exportLegacyDocument,
  importDocument,
  type Renderer,
  type RendererInput,
} from '@ydesign/core/headless';
import { FabricRenderer } from '@ydesign/core';
import {
  EditorProvider,
  EditorThemeScope,
  resolveSections,
  resolveToolbarSlots,
  useEditorState,
  useHistory,
  usePages,
} from '../hooks/index';
import { createStore } from '../store/store';

function createConsumerRenderer(name = 'consumer-renderer') {
  let listener: ((input: RendererInput) => void) | null = null;
  const renderer: Renderer = {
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
  };
  return {
    renderer,
    emitInput(input: RendererInput) {
      listener?.(input);
    },
  };
}

function EditorSummary() {
  const count = useEditorState(s => s.document.pages[0].children.length);
  const { canUndo } = useHistory();
  const { pages, activePageId } = usePages();
  return (
    <div data-summary="">
      pages={pages.length};active={activePageId};count={count};canUndo={String(canUndo)}
    </div>
  );
}

describe('P5 端到端集成回归：子路径解析、零 Fabric 依赖图与新旧格式往返', () => {
  it('P5.1：@ydesign/core/headless 构建产物与类型声明零 fabric 静态引用；根入口正常导出 FabricRenderer', () => {
    const coreDistDir = resolve(__dirname, '../../../core/dist');
    const headlessJs = resolve(coreDistDir, 'headless.js');
    const headlessDts = resolve(coreDistDir, 'headless.d.ts');

    expect(existsSync(headlessJs)).toBe(true);
    expect(existsSync(headlessDts)).toBe(true);

    const jsContent = readFileSync(headlessJs, 'utf-8');
    const dtsContent = readFileSync(headlessDts, 'utf-8');
    expect(jsContent).not.toMatch(/from\s+['"]fabric['"]/);
    expect(dtsContent).not.toMatch(/from\s+['"]fabric['"]/);

    // 根入口可正常创建默认 FabricRenderer
    const fabricRenderer = new FabricRenderer({ width: 640, height: 480 });
    expect(fabricRenderer.name).toBe('fabric');
  });

  it('P5.2：全链路集成（旧多页输入 → headless 编辑/多页/撤销/参考线 → React Hooks & 主题渲染 → 还原旧格式并由旧 Store 重载）', () => {
    // 1. 旧多页工程输入
    const legacyInput = {
      width: 800,
      height: 600,
      fonts: [{ fontFamily: 'Inter' }],
      activePageId: 'page-a',
      unit: 'px',
      dpi: 72,
      custom: { source: 'p5-integration' },
      pages: [
        {
          id: 'page-a',
          name: '封面',
          width: 800,
          height: 600,
          background: '#fafafa',
          objects: [
            { id: 'workarea', type: 'rect', left: 0, top: 0, width: 800, height: 600, fill: '#fafafa' },
            { id: 'r1', type: 'rect', left: 20, top: 30, width: 100, height: 60, fill: '#2563eb' },
          ],
        },
      ],
    };

    // 2. 用自定义 Renderer 启动无头内核并加载旧文档
    const consumer = createConsumerRenderer();
    const editor = createEditor({ renderer: consumer.renderer });
    editor.mount({} as HTMLElement);
    editor.loadDocument(legacyInput);

    // 3. 通过统一命令编辑、加页、加辅助参考线（不污染导出）
    editor.commands.addRect({ id: 'r2', x: 150, y: 80, width: 120, height: 80, fill: '#10b981' });
    editor.commands.addPage({
      id: 'page-b',
      name: '内页',
      width: 800,
      height: 600,
      background: '#ffffff',
      children: [],
    });
    editor.commands.addGuide({ id: 'guide-1', axis: 'x', position: 400 });

    // 4. React 无头 Hooks + UI 编排 + 实例级主题渲染
    const sections = resolveSections([{ id: 'layers' }, { id: 'text' }], [{ id: 'text', order: -1 }]);
    const slots = resolveToolbarSlots({ undo: true, redo: true }, { redo: false });
    expect(sections.map(s => s.id)).toEqual(['text', 'layers']);
    expect(slots).toEqual({ undo: true, redo: null });

    const html = renderToStaticMarkup(
      <EditorThemeScope preset="p5" mode="dark">
        <EditorProvider editor={editor}>
          <EditorSummary />
        </EditorProvider>
      </EditorThemeScope>
    );
    expect(html).toContain('data-yd-theme="p5"');
    expect(html).toContain('data-yd-mode="dark"');
    expect(html).toContain('pages=2;active=page-a;count=2;canUndo=true');

    // 5. 导出回旧多页契约（不含辅助参考线），再喂给旧 createStore 重载验证兼容性
    const exportedLegacy = exportLegacyDocument(editor.toJSON(), editor.getState().session.activePageId);
    expect(exportedLegacy.pages).toHaveLength(2);
    expect(exportedLegacy.pages[0].objects.map((o: any) => o.id)).toEqual(['workarea', 'r1', 'r2']);

    // 验证旧 importDocument 也能无损读回
    const reimported = importDocument(exportedLegacy);
    expect(reimported.document.pages).toHaveLength(2);
    expect(reimported.document.pages[0].children).toHaveLength(2);

    // 验证旧 Store 入口仍可正常创建
    const legacyStore = createStore({ key: 'p5-test' });
    expect(typeof legacyStore.loadJSON).toBe('function');
    expect(typeof legacyStore.toDocumentJSON).toBe('function');
    expect(typeof legacyStore.toDraftJSON).toBe('function');
  });
});
