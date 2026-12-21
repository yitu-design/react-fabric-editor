import { deepClone } from '../document/document';
import type { EditorDocument } from '../models/schema';
import { definePlugin, type EditorPlugin } from '../plugin/types';

export interface HistoryPluginOptions {
  limit?: number;
}

export function createHistoryPlugin(options?: HistoryPluginOptions): EditorPlugin {
  const limit = options?.limit ?? 50;

  return definePlugin({
    name: 'history',
    setup(ctx) {
      const undos: EditorDocument[] = [];
      const redos: EditorDocument[] = [];

      const syncStatus = () => {
        ctx.setHistoryStatus(undos.length > 0, redos.length > 0);
      };

      const offDocChanged = ctx.on('document:changed', event => {
        if (event.source === 'history') return;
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
