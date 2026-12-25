import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { createEditor } from '@ydesign/core/headless';
import {
  EditorProvider,
  EditorThemeScope,
  buildThemeCssVars,
  useEditorState,
  useHistory,
  usePages,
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

describe('P4：React 无头 Hooks 绑定、实例级主题隔离', () => {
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
