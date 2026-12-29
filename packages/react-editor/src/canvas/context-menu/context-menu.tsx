import { useCallback, useMemo, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { observer } from 'mobx-react-lite';
import { getElementBounds, type DesignElement } from '@ydesign/core/headless';
import {
  Copy,
  Trash2,
  LockKeyhole,
  LockKeyholeOpen,
  ChevronUp,
  ChevronsUp,
  ChevronDown,
  ChevronsDown,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import type { StoreType } from '../../model/store';
import { useActivePage, useSelection } from '../../hooks';
import { useDuplicateElement } from '../../hooks/use-duplicate-element';
import { useRemoveElement } from '../../hooks/use-remove-element';
import { useLock } from '../../hooks/use-lock';
import { translate } from '@/utils/l10n';

export type ContextMenuOffset = { x: number; y: number };

export type ContextMenuProps = {
  store: StoreType;
  isOpen: boolean;
  offset: ContextMenuOffset;
  setIsOpen: (open: boolean) => void;
};

/** 将浏览器坐标换算为页面文档坐标（相对画板左上角）。 */
function clientToDocument(
  clientX: number,
  clientY: number,
  canvasRect: DOMRect,
  viewport: { zoom: number; x: number; y: number }
) {
  return {
    x: (clientX - canvasRect.left - viewport.x) / viewport.zoom,
    y: (clientY - canvasRect.top - viewport.y) / viewport.zoom,
  };
}

function hitTestElement(elements: readonly DesignElement[], x: number, y: number): DesignElement | null {
  // 顶层优先：children 自下而上，从后往前命中
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.visible === false) continue;
    const b = getElementBounds(el);
    if (x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY) return el;
  }
  return null;
}

/**
 * 画布右键菜单（对齐 Polotno ContextMenu 能力）。
 * 无选区时不渲染；由 Workspace 在 contextmenu 时打开。
 */
export const ContextMenu = observer(({ store, isOpen, offset, setIsOpen }: ContextMenuProps) => {
  const { elements, selectionIds } = useSelection(store);
  const { children } = useActivePage(store);
  const { commands } = store.editor;
  const { disabled: dupDisabled, duplicate } = useDuplicateElement({ store });
  const { disabled: removeDisabled, remove } = useRemoveElement({ store });
  const { disabled: lockDisabled, locked, lock, unlock } = useLock({ store });

  const selectedIds = new Set(selectionIds);
  const canMove = (step: 1 | -1) =>
    children.some((element, index) => {
      const neighbor = children[index + step];
      return selectedIds.has(element.id) && neighbor && !selectedIds.has(neighbor.id);
    });
  const canMoveUp = canMove(1);
  const canMoveDown = canMove(-1);

  const anchor = useMemo(
    () => ({
      getBoundingClientRect: () => ({
        x: offset.x,
        y: offset.y,
        width: 0,
        height: 0,
        top: offset.y,
        left: offset.x,
        right: offset.x,
        bottom: offset.y,
        toJSON() {
          return {};
        },
      }),
    }),
    [offset.x, offset.y]
  );

  if (!isOpen || elements.length === 0) return null;

  const LockIcon = locked ? LockKeyhole : LockKeyholeOpen;

  return (
    <DropdownMenu open={isOpen} onOpenChange={open => { if (!open) setIsOpen(false); }}>
      <DropdownMenuContent
        anchor={anchor}
        side="right"
        align="start"
        sideOffset={4}
        className="yd-context-menu min-w-44"
      >
        <DropdownMenuItem
          disabled={lockDisabled}
          onClick={() => {
            if (locked) unlock();
            else lock();
          }}
        >
          <LockIcon />
          <span>{translate(locked ? 'contextMenu.unlock' : 'contextMenu.lock')}</span>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={dupDisabled} onClick={() => duplicate()}>
          <Copy />
          <span>{translate('contextMenu.duplicate')}</span>
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" disabled={removeDisabled} onClick={() => remove()}>
          <Trash2 />
          <span>{translate('contextMenu.remove')}</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        {/* 图层项内联展开：子菜单 Portal 悬停穿越空隙时会关掉整单 */}
        <DropdownMenuGroup>
          <DropdownMenuLabel>{translate('toolbar.layering')}</DropdownMenuLabel>
          <DropdownMenuItem disabled={!canMoveUp} onClick={() => commands.arrangeSelection('front')}>
            <ChevronsUp />
            <span>{translate('toolbar.toForward')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canMoveUp} onClick={() => commands.arrangeSelection('forward')}>
            <ChevronUp />
            <span>{translate('toolbar.up')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canMoveDown} onClick={() => commands.arrangeSelection('backward')}>
            <ChevronDown />
            <span>{translate('toolbar.down')}</span>
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!canMoveDown} onClick={() => commands.arrangeSelection('back')}>
            <ChevronsDown />
            <span>{translate('toolbar.toBottom')}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
});

export function useContextMenuState() {
  const [isOpen, setIsOpen] = useState(false);
  const [offset, setOffset] = useState<ContextMenuOffset>({ x: 0, y: 0 });
  const open = useCallback((next: ContextMenuOffset) => {
    setOffset(next);
    setIsOpen(true);
  }, []);
  const close = useCallback(() => setIsOpen(false), []);
  return { isOpen, offset, setIsOpen, open, close, props: { isOpen, offset, setIsOpen } };
}

/**
 * Workspace 右键：命中元素则选中并打开菜单；点空白则清空选区并关闭。
 */
export function handleWorkspaceContextMenu(
  event: ReactMouseEvent | MouseEvent,
  store: StoreType,
  options: {
    open: (offset: ContextMenuOffset) => void;
    close: () => void;
    canvasEl: HTMLElement | null;
    viewport: { zoom: number; x: number; y: number };
    pageChildren: readonly DesignElement[];
    selectionIds: readonly string[];
    overlayBlocked: boolean;
  }
) {
  event.preventDefault();
  event.stopPropagation();

  if (options.overlayBlocked || !options.canvasEl) {
    options.close();
    return;
  }

  const { clientX, clientY } = event;
  const rect = options.canvasEl.getBoundingClientRect();
  const point = clientToDocument(clientX, clientY, rect, options.viewport);
  const hit = hitTestElement(options.pageChildren, point.x, point.y);

  if (!hit) {
    store.editor.commands.select([]);
    options.close();
    return;
  }

  if (!options.selectionIds.includes(hit.id)) {
    store.editor.commands.select([hit.id]);
  }
  options.open({ x: clientX, y: clientY });
}

export default ContextMenu;
