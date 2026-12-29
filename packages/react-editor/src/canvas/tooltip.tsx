import { useCallback, useLayoutEffect, useReducer, useRef, type CSSProperties } from 'react';
import { observer } from 'mobx-react-lite';
import { getElementBounds, type Bounds } from '@ydesign/core/headless';
import type { StoreType } from '../model/store';
import { useEditorState, useOverlay, usePreviewSelection, useSelection, useViewport } from '../hooks';
import { DuplicateButton } from '../toolbar/duplicate-button';
import { RemoveButton } from '../toolbar/remove-button';
import { PositionPicker } from '../toolbar/position-picker';
import { GroupButton } from '../toolbar/group-button';
import type { ToolbarComponents } from '../toolbar/registry';

export type TooltipComponents = Pick<ToolbarComponents, 'Position' | 'Duplicate' | 'Remove' | 'Group'>;

export interface TooltipSafeArea {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export interface TooltipProps {
  store: StoreType;
  /** 覆盖默认按钮；与 Toolbar 的 components 槽位同名 */
  components?: TooltipComponents;
  /** 相对 Workspace 边缘的避让区（如底部缩放条） */
  tooltipSafeArea?: TooltipSafeArea;
}

const BAR_HEIGHT = 34;
const ABOVE_GAP = 48;
const PREFERRED_OFFSET = 80;

function unionElementBounds(elements: Parameters<typeof getElementBounds>[0][]): Bounds | null {
  if (elements.length === 0) return null;
  const boxes = elements.map(getElementBounds);
  return {
    minX: Math.min(...boxes.map(b => b.minX)),
    minY: Math.min(...boxes.map(b => b.minY)),
    maxX: Math.max(...boxes.map(b => b.maxX)),
    maxY: Math.max(...boxes.map(b => b.maxY)),
  };
}

/**
 * 选区旁悬浮操作条（Polotno Tooltip 同类能力）。
 * 用文档包围盒 + viewport 换算到 Workspace 坐标；拖拽/变换/裁剪/绘制/文字编辑时隐藏。
 */
export const Tooltip = observer(({ store, components = {}, tooltipSafeArea }: TooltipProps) => {
  const { selectionIds } = useSelection(store);
  const elements = usePreviewSelection(store);
  const viewport = useViewport(store);
  const overlay = useOverlay(store);
  const previewActive = useEditorState(s => s.preview.active, store);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [, bump] = useReducer((n: number) => n + 1, 0);

  const setBar = useCallback((node: HTMLDivElement | null) => {
    barRef.current = node;
    if (node) bump();
  }, []);

  // 选区或视口变化后量一次宽度，便于水平夹紧
  useLayoutEffect(() => {
    if (!selectionIds.length) return;
    const id = requestAnimationFrame(bump);
    return () => cancelAnimationFrame(id);
  }, [selectionIds, viewport.zoom, viewport.x, viewport.y, elements]);

  const hide =
    selectionIds.length === 0 ||
    previewActive ||
    Boolean(overlay?.croppingElementId) ||
    Boolean(overlay?.drawing) ||
    Boolean(overlay?.textEditing);

  if (hide) return null;

  const bounds = unionElementBounds(elements);
  if (!bounds) return null;

  const { zoom, x: vx, y: vy } = viewport;
  const selLeft = bounds.minX * zoom + vx;
  const selTop = bounds.minY * zoom + vy;
  const selRight = bounds.maxX * zoom + vx;
  const selBottom = bounds.maxY * zoom + vy;
  const selWidth = selRight - selLeft;
  const centerX = (selLeft + selRight) / 2;

  const safeTop = tooltipSafeArea?.top ?? 0;
  const safeBottom = tooltipSafeArea?.bottom ?? 45;
  const safeLeft = tooltipSafeArea?.left ?? 0;
  const safeRight = tooltipSafeArea?.right ?? 0;

  const barWidth = barRef.current?.offsetWidth ?? 0;
  const workspace = barRef.current?.offsetParent as HTMLElement | null;
  const workspaceWidth = workspace?.clientWidth ?? Number.POSITIVE_INFINITY;
  const workspaceHeight = workspace?.clientHeight ?? Number.POSITIVE_INFINITY;

  // 优先浮在选区上方；上方不够则改到下方
  const preferredY = selTop - PREFERRED_OFFSET;
  const minCenterY = safeTop + 8 + BAR_HEIGHT / 2;
  const maxCenterY = Number.isFinite(workspaceHeight)
    ? workspaceHeight - safeBottom - 8 - BAR_HEIGHT / 2
    : preferredY;
  let centerY = preferredY;
  if (Number.isFinite(workspaceHeight)) {
    centerY = Math.max(minCenterY, preferredY);
  }
  if (centerY + BAR_HEIGHT / 2 > selTop - ABOVE_GAP) {
    centerY = selBottom + PREFERRED_OFFSET;
  }
  if (Number.isFinite(workspaceHeight)) {
    centerY = Math.min(maxCenterY, Math.max(minCenterY, centerY));
  }

  let left = centerX;
  const visibleEnough =
    selRight >= Math.min(50, selWidth / 2) && selLeft <= workspaceWidth - Math.min(50, selWidth / 2);
  if (Number.isFinite(workspaceWidth) && barWidth > 0 && visibleEnough) {
    const minX = 8 + barWidth / 2 + safeLeft;
    const maxX = workspaceWidth - 8 - barWidth / 2 - safeRight;
    if (maxX >= minX) left = Math.max(minX, Math.min(left, maxX));
  }

  const Position = components.Position || PositionPicker;
  const Duplicate = components.Duplicate || DuplicateButton;
  const Remove = components.Remove || RemoveButton;
  const Group = components.Group || GroupButton;

  const style: CSSProperties = {
    position: 'absolute',
    left,
    top: centerY,
    transform: 'translate(-50%, -50%)',
    zIndex: 9,
    pointerEvents: 'auto',
    visibility: barWidth > 0 ? 'visible' : 'hidden',
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-[9]">
      <div
        ref={setBar}
        className="yd-selection-tooltip flex h-[34px] items-center gap-0.5 rounded-md border border-border bg-popover px-0.5 text-popover-foreground shadow-md"
        style={style}
        onMouseDown={e => e.stopPropagation()}
      >
        <Group store={store} />
        <Duplicate store={store} />
        <Remove store={store} />
        <Position store={store} />
      </div>
    </div>
  );
});

export default Tooltip;
