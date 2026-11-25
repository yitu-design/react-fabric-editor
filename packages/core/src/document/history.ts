/**
 * 统一时间线历史：文档结构操作与页内画布操作按发生顺序交错。
 *
 * 撤销必须按时间倒序（后发生的先撤），不能「永远先撤文档」。
 * 例：删页 → 在上一页改字 → Undo 应先撤改字，再撤删页。
 * 例：改字 → 删页 → Undo 恢复页后，仍可继续 Undo 页内改字（依赖按页缓存的画布栈）。
 *
 * 详见 docs/architecture/multi-page-scenes.md §9
 */
import type { PageSnapshot } from './document';
import { deepClone } from './document';

export type DocumentHistoryType =
  | 'add-page'
  | 'clone-page'
  | 'delete-page'
  | 'move-page'
  | 'replace-page'
  | 'import-page';

/** 一帧文档快照：足以还原 pages[] + 当前页指针 */
export interface DocumentHistoryEntry {
  type: DocumentHistoryType;
  pages: PageSnapshot[];
  activePageId: string;
  width: number;
  height: number;
}

/** 统一时间线条目：document 存整表快照；canvas 带 pageId，真实栈在 HistoryHandler / 按页缓存 */
export type UnifiedHistoryItem =
  | { kind: 'document'; entry: DocumentHistoryEntry }
  | { kind: 'canvas'; pageId: string };

/** 单页画布历史缓存（离开该页时存，切回 / 文档恢复后还） */
export interface PageCanvasHistoryCache {
  undos: any[];
  redos: any[];
  current: any[];
  currentBgColor: any;
}

export const DOCUMENT_HISTORY_LIMIT = 50;

export function createDocumentHistoryEntry(
  type: DocumentHistoryType,
  input: {
    pages: PageSnapshot[];
    activePageId: string;
    width: number;
    height: number;
  }
): DocumentHistoryEntry {
  return {
    type,
    pages: deepClone(input.pages),
    activePageId: input.activePageId,
    width: input.width,
    height: input.height,
  };
}

/** 压入统一栈，超限丢最旧；新操作清空 redo */
export function pushUnifiedHistory(
  undos: UnifiedHistoryItem[],
  redos: UnifiedHistoryItem[],
  item: UnifiedHistoryItem,
  limit = DOCUMENT_HISTORY_LIMIT
): { undos: UnifiedHistoryItem[]; redos: UnifiedHistoryItem[] } {
  const nextUndos = [...undos, item];
  while (nextUndos.length > limit) {
    nextUndos.shift();
  }
  return { undos: nextUndos, redos: [] };
}

/**
 * 仅剥掉某一页的 canvas 标记（该页画布栈被意外清空时用）。
 * 切页本身不应调用——其它页的 canvas 标记仍有效（配合按页缓存）。
 */
export function stripCanvasHistoryMarkersForPage(
  items: UnifiedHistoryItem[],
  pageId: string
): UnifiedHistoryItem[] {
  return items.filter(item => !(item.kind === 'canvas' && item.pageId === pageId));
}
