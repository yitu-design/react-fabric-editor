import { useEffect, useRef, type CSSProperties } from 'react';
import { EditorCanvas, useResolvedThemeMode } from '../hooks';
import type { StoreType } from '../model/store';

// 标尺画在 canvas 上，用不了 CSS 变量
const DARK_RULER = { background: '#18181b', border: '#3f3f46', text: '#a1a1aa' };

export interface WorkspaceProps {
  store: StoreType;
  className?: string;
  style?: CSSProperties;
}

/** 只挂载宿主传入的实例。尺寸、透明底纹和指针交互由 core 的渲染器和插件处理。 */
export const Workspace = ({ store, className, style }: WorkspaceProps) => {
  const root = useRef<HTMLDivElement>(null);
  const mode = useResolvedThemeMode();
  useEffect(() => store.bindKeyboard(root.current!), [store]);
  useEffect(() => {
    store.editor.commands.setRulerColors(mode === 'dark' ? DARK_RULER : {});
  }, [store, mode]);

  return (
    <div ref={root} style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden', ...style }}
      className={`bg-[#ecf0f1] dark:bg-[#1c1c1c] ${className ?? ''}`}>
      <EditorCanvas store={store} style={{ position: 'absolute', inset: 0 }} />
      <div className="inside-shadow pointer-events-none absolute inset-0 shadow-inner" />
      {store.showCredit && (
        <a href="https://github.com/yitu-design/react-fabric-editor" target="_blank" rel="noreferrer"
          className="absolute right-3 top-3 rounded bg-background px-2 py-1 text-xs text-muted-foreground hover:text-foreground">
          YDesign
        </a>
      )}
    </div>
  );
};

export default Workspace;
