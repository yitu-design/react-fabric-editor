import { deepClone } from '../document/document';
import type { EditorDocument } from '../models/schema';
import { definePlugin, type EditorPlugin } from '../plugin/types';

export interface HistoryPluginOptions {
  limit?: number;
  /** 相同 mergeKey 的提交在此间隔内合并为一条历史（毫秒） */
  mergeInterval?: number;
}

export function createHistoryPlugin(options?: HistoryPluginOptions): EditorPlugin {
  const limit = options?.limit ?? 50;
  const mergeInterval = options?.mergeInterval ?? 500;

  return definePlugin({
    name: 'history',
    setup(ctx) {
      const undos: EditorDocument[] = [];
      const redos: EditorDocument[] = [];

      let lastMerge: { key: string; time: number } | null = null;

      const syncStatus = () => {
        ctx.setHistoryStatus(undos.length > 0, redos.length > 0);
      };

      const offDocChanged = ctx.on('document:changed', event => {
        if (event.source === 'layout') return;
        const now = Date.now();
        const merging =
          event.source === 'command' &&
          event.mergeKey !== undefined &&
          lastMerge?.key === event.mergeKey &&
          now - lastMerge.time <= mergeInterval;
        lastMerge =
          event.source === 'command' && event.mergeKey !== undefined ? { key: event.mergeKey, time: now } : null;
        if (merging || event.source === 'history') return;
        if (event.source === 'load') {
          undos.length = 0;
          redos.length = 0;
          syncStatus();
          return;
        }
        undos.push(deepClone(event.previousDocument));
        while (undos.length > limit) {
          undos.shift();
        }
        redos.length = 0;
        syncStatus();
      });

      ctx.registerCommand('undo', () => {
        if (undos.length === 0) return false;
        const current = deepClone(ctx.getState().document);
        const prev = undos.pop()!;
        redos.push(current);
        ctx.applyHistoryDocument(prev, undos.length > 0, redos.length > 0);
        return true;
      });

      ctx.registerCommand('redo', () => {
        if (redos.length === 0) return false;
        const current = deepClone(ctx.getState().document);
        const next = redos.pop()!;
        undos.push(current);
        ctx.applyHistoryDocument(next, undos.length > 0, redos.length > 0);
        return true;
      });

      syncStatus();

      return () => {
        offDocChanged();
        undos.length = 0;
        redos.length = 0;
      };
    },
  });
}
