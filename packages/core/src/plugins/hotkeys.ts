import { definePlugin, type EditorPlugin } from '../plugin/types';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).tagName !== 'string') return false;
  const el = target as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return Boolean(el.isContentEditable);
}

/**
 * 通用快捷键插件（浏览器环境下自动绑定，Node 无头环境下安全跳过）：
 * - Cmd/Ctrl + A：全选画布元素
 * - Cmd/Ctrl + Z：撤销
 * - Cmd/Ctrl + Shift + Z / Ctrl + Y：重做
 * - Cmd/Ctrl + D：复制选中元素
 * - Delete / Backspace：删除选中元素
 */
export function createHotkeysPlugin(): EditorPlugin {
  return definePlugin({
    name: 'hotkeys',
    setup(ctx) {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
        return;
      }

      const onKeyDown = (e: KeyboardEvent) => {
        if (isEditableTarget(e.target)) return;
        const mod = e.metaKey || e.ctrlKey;
        const key = e.key.toLowerCase();

        if (mod && key === 'a') {
          e.preventDefault();
          const s = ctx.getState();
          const page = s.document.pages.find(p => p.id === s.session.activePageId);
          if (page) {
            ctx.select(page.children.filter(el => el.visible).map(el => el.id));
          }
          return;
        }

        if (mod && key === 'z' && !e.shiftKey) {
          e.preventDefault();
          ctx.executeCommand?.('undo');
          return;
        }

        if ((mod && key === 'z' && e.shiftKey) || (e.ctrlKey && key === 'y')) {
          e.preventDefault();
          ctx.executeCommand?.('redo');
          return;
        }

        if (mod && key === 'd') {
          if (ctx.getState().session.selectionIds.length === 0) return;
          e.preventDefault();
          ctx.executeCommand?.('duplicateSelection');
          return;
        }

        if (key === 'backspace' || key === 'delete') {
          const ids = ctx.getState().session.selectionIds;
          if (ids.length === 0) return;
          e.preventDefault();
          ctx.transaction(tx => {
            for (const id of ids) tx.removeElement(id);
          });
          ctx.select([]);
        }
      };

      window.addEventListener('keydown', onKeyDown);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
      };
    },
  });
}
