import { useEffect, useRef, type CSSProperties } from 'react';
import { observer } from 'mobx-react-lite';
import { EditorCanvas, useActivePage, useOverlay, useResolvedThemeMode, useSelection, useViewport } from '../hooks';
import type { StoreType } from '../model/store';
import { Tooltip, type TooltipComponents, type TooltipSafeArea } from './tooltip';
import { ContextMenu, handleWorkspaceContextMenu, useContextMenuState } from './context-menu/context-menu';

// 标尺画在 canvas 上，用不了 CSS 变量
const DARK_RULER = { background: '#18181b', border: '#3f3f46', text: '#a1a1aa' };

export interface WorkspaceProps {
  store: StoreType;
  className?: string;
  style?: CSSProperties;
  /** 选区旁悬浮操作条；传 false 关闭 */
  tooltip?: boolean | { components?: TooltipComponents; tooltipSafeArea?: TooltipSafeArea };
  /** 画布右键菜单；传 false 关闭 */
  contextMenu?: boolean;
}

/** 只挂载宿主传入的实例。尺寸、透明底纹和指针交互由 core 的渲染器和插件处理。 */
export const Workspace = observer(({ store, className, style, tooltip = true, contextMenu = true }: WorkspaceProps) => {
  const root = useRef<HTMLDivElement>(null);
  const mode = useResolvedThemeMode();
  const menu = useContextMenuState();
  const viewport = useViewport(store);
  const { children } = useActivePage(store);
  const { selectionIds } = useSelection(store);
  const overlay = useOverlay(store);

  useEffect(() => store.bindKeyboard(root.current!), [store]);
  useEffect(() => {
    store.editor.commands.setRulerColors(mode === 'dark' ? DARK_RULER : {});
  }, [store, mode]);

  // Fabric 默认 stopContextMenu 会 stopPropagation，冒泡到 React onContextMenu 收不到；
  // 用捕获阶段在 Workspace 上先处理（Polotno 是 Stage.onContextMenu，我们这边等价）。
  useEffect(() => {
    if (!contextMenu) return;
    const el = root.current;
    if (!el) return;
    const overlayBlocked = Boolean(overlay?.croppingElementId || overlay?.drawing || overlay?.textEditing);
    const onContextMenu = (event: Event) => {
      const canvasEl = el.querySelector<HTMLElement>('[data-yd-canvas]') ?? el;
      handleWorkspaceContextMenu(event as MouseEvent, store, {
        open: menu.open,
        close: menu.close,
        canvasEl,
        viewport,
        pageChildren: children,
        selectionIds,
        overlayBlocked,
      });
    };
    el.addEventListener('contextmenu', onContextMenu, true);
    return () => el.removeEventListener('contextmenu', onContextMenu, true);
  }, [contextMenu, store, viewport, children, selectionIds, overlay, menu.open, menu.close]);

  const tooltipProps = tooltip === true ? {} : tooltip === false ? null : tooltip;

  return (
    <div
      ref={root}
      style={{ flex: 1, position: 'relative', minHeight: 0, overflow: 'hidden', ...style }}
      className={`bg-[#ecf0f1] dark:bg-[#1c1c1c] ${className ?? ''}`}
    >
      <EditorCanvas store={store} style={{ position: 'absolute', inset: 0 }} />
      <div className="inside-shadow pointer-events-none absolute inset-0 shadow-inner" />
      {tooltipProps && <Tooltip store={store} {...tooltipProps} />}
      {contextMenu && <ContextMenu store={store} {...menu.props} />}
      {store.showCredit && (
        <a href="https://github.com/yitu-design/react-fabric-editor" target="_blank" rel="noreferrer"
          className="absolute right-3 top-3 rounded bg-background px-2 py-1 text-xs text-muted-foreground hover:text-foreground">
          YDesign
        </a>
      )}
    </div>
  );
});

export default Workspace;
