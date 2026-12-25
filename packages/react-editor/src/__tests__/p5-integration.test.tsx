import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi } from 'vitest';
import {
  createEditor,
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

describe('P5 端到端集成回归：子路径解析、零 Fabric 依赖图与 v2 文档往返', () => {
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

  it('P5.2：全链路集成（v2 文档 → headless 编辑/多页/撤销/参考线 → React Hooks & 主题渲染 → 读回文档）', () => {
    const input = {
      schemaVersion: '2.0.0',
      fonts: [{ fontFamily: 'Inter' }],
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
          children: [
            {
              id: 'r1',
              type: 'rect',
              x: 20,
              y: 30,
              width: 100,
              height: 60,
              rotation: 0,
              scaleX: 1,
              scaleY: 1,
              opacity: 1,
              visible: true,
              locked: false,
              fill: '#2563eb',
            },
          ],
        },
      ],
    };

    const consumer = createConsumerRenderer();
    const editor = createEditor({ renderer: consumer.renderer });
    editor.mount({} as HTMLElement);
    editor.loadDocument(input);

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

    // 5. 导出 v2 文档（不含辅助参考线），再读回
    const exported = editor.toJSON();
    expect(exported.pages).toHaveLength(2);
    expect(exported.pages[0].children.map(el => el.id)).toEqual(['r1', 'r2']);
    const reimported = importDocument(exported);
    expect(reimported.document.pages).toHaveLength(2);
    expect(reimported.document.pages[0].children).toHaveLength(2);

    // 验证新 Store 入口可正常创建与读写 v2 文档
    const store = createStore({ key: 'p5-test' });
    expect(typeof store.loadJSON).toBe('function');
    expect(typeof store.toJSON).toBe('function');
    expect(typeof store.on).toBe('function');
    expect(store.pages).toHaveLength(1);
    void store.destroy();
  });
});
