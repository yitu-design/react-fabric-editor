import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { createEditor } from '@ydesign/core/headless';
import {
  EditorProvider,
  EditorThemeScope,
  buildThemeCssVars,
  resolveSections,
  resolveToolbarSlots,
  useEditorState,
  useHistory,
  usePages,
  type SectionItem,
} from '../index';

function StatusReadout({ label }: { label: string }) {
  const count = useEditorState(s => s.document.pages[0].children.length);
  const { canUndo } = useHistory();
  const { activePageId } = usePages();
  return (
    <span data-label={label}>
      {label}:{count}:{String(canUndo)}:{activePageId}
    </span>
  );
}

describe('P4：React 无头 Hooks 绑定、UI 扩展编排与实例级主题隔离', () => {
  it('P4.1：双 EditorProvider 实例完全隔离，互不干扰状态与历史', () => {
    const e1 = createEditor({ width: 400, height: 300 });
    const e2 = createEditor({ width: 800, height: 600 });

    e1.commands.addRect({ id: 'r1', x: 10, y: 20 });

    const html = renderToStaticMarkup(
      <div>
        <EditorProvider editor={e1}>
          <StatusReadout label="inst1" />
        </EditorProvider>
        <EditorProvider editor={e2}>
          <StatusReadout label="inst2" />
        </EditorProvider>
      </div>
    );

    expect(html).toContain('inst1:1:true:page-1');
    expect(html).toContain('inst2:0:false:page-1');
  });

  it('P4.2：resolveSections 支持排序、替换、移除与追加；resolveToolbarSlots 支持默认、隐藏与替换', () => {
    const defaults: SectionItem[] = [
      { id: 'templates', label: 'Templates' },
      { id: 'text', label: 'Text' },
      { id: 'photos', label: 'Photos' },
    ];

    const resolved = resolveSections(
      defaults,
      [
        { id: 'photos', enabled: false },
        { id: 'text', order: -1, replace: { id: 'text', label: 'Custom Text' } },
      ],
      [{ id: 'brand', label: 'Brand', order: 10 }]
    );

    expect(resolved.map(s => `${s.id}:${s.label}`)).toEqual([
      'text:Custom Text',
      'templates:Templates',
      'brand:Brand',
    ]);

    const slots = resolveToolbarSlots(
      { bold: 'default-bold', italic: 'default-italic', align: 'default-align' },
      { italic: false, align: 'custom-align' }
    );
    expect(slots).toEqual({
      bold: 'default-bold',
      italic: null,
      align: 'custom-align',
    });
  });

  it('P4.3：EditorThemeScope 实例级隔离换肤，在根节点注入 --yd-* 变量且不修改宿主文档', () => {
    const darkVars = buildThemeCssVars({ mode: 'dark', tokens: { accent: '#ff0066' } });
    expect(darkVars['--yd-bg']).toBe('#18181b');
    expect(darkVars['--yd-accent']).toBe('#ff0066');

    const html = renderToStaticMarkup(
      <div>
        <EditorThemeScope preset="minimal" mode="light">
          <span>A</span>
        </EditorThemeScope>
        <EditorThemeScope preset="pro" mode="dark" tokens={{ accent: '#22c55e' }}>
          <span>B</span>
        </EditorThemeScope>
      </div>
    );

    expect(html).toContain('data-yd-theme="minimal"');
    expect(html).toContain('data-yd-mode="light"');
    expect(html).toContain('data-yd-theme="pro"');
    expect(html).toContain('data-yd-mode="dark"');
    expect(html).toContain('--yd-accent:#22c55e');
  });
});
