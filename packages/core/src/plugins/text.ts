import type { DesignElement, TextElement } from '../models/schema';
import { resolveUnlockedPatch } from '../models/style';
import { applyTextStyle, getTextStyle, getTogglePatch, isTextToggleOn, type TextStylePatch, type TextToggle } from '../models/text';
import { definePlugin, type EditorPlugin } from '../plugin/types';

/**
 * 文字插件（与渲染器无关）。
 * 正在编辑且选中了部分文字时，样式只作用于选中部分；否则作用于选区内全部未锁定的文字元素，包括组内文字。
 */
export function createTextPlugin(): EditorPlugin {
  return definePlugin({
    name: 'text',
    setup(ctx) {
      const getSelected = (): DesignElement[] => {
        const { document, session } = ctx.getState();
        const page = document.pages.find(p => p.id === session.activePageId);
        return (page?.children ?? []).filter(el => session.selectionIds.includes(el.id));
      };
      const collectTexts = (elements: readonly DesignElement[]): TextElement[] =>
        elements.flatMap(el => (el.locked ? [] : el.type === 'text' ? [el] : el.type === 'group' ? collectTexts(el.children) : []));
      const rangeOf = (id: string) => {
        const editing = ctx.getState().session.overlay?.textEditing;
        return editing?.elementId === id ? editing : null;
      };

      const setTextStyle = (patch: TextStylePatch): boolean => {
        const selected = getSelected();
        const updates = selected
          .map(root => ({
            id: root.id,
            range: rangeOf(root.id),
            patch: resolveUnlockedPatch(root, el => (el.type === 'text' ? applyTextStyle(el, patch, rangeOf(el.id)) : null)),
          }))
          .filter(update => update.patch);
        if (updates.length > 0) {
          const target = updates.map(u => `${u.id}:${u.range?.start ?? ''}-${u.range?.end ?? ''}`).join(',');
          ctx.transaction(
            tx => {
              for (const update of updates) tx.updateElement(update.id, update.patch!);
            },
            // 拖动滑杆等连续调整同一属性时合并为一条历史
            { mergeKey: `text-style:${Object.keys(patch).sort().join('+')}:${target}` }
          );
        }
        return collectTexts(selected).length > 0;
      };

      ctx.registerCommand('setTextStyle', setTextStyle);

      // 粗体、斜体、下划线、删除线：全部已开启时关闭，否则全部开启
      ctx.registerCommand('toggleTextStyle', (toggle: TextToggle): boolean => {
        const targets = collectTexts(getSelected());
        if (targets.length === 0) return false;
        const allOn = targets.every(el => isTextToggleOn(getTextStyle(el, rangeOf(el.id)), toggle));
        return setTextStyle(getTogglePatch(toggle, !allOn));
      });

      // 缺省编辑当前选中的单个文字；未处理时返回 false
      ctx.registerCommand('startTextEditing', (id?: string): boolean => {
        const { selectionIds } = ctx.getState().session;
        const targetId = id ?? (selectionIds.length === 1 ? selectionIds[0] : undefined);
        if (!targetId) return false;
        return ctx.getRenderer()?.startTextEditing?.(targetId) ?? false;
      });
      ctx.registerCommand('stopTextEditing', () => ctx.getRenderer()?.stopTextEditing?.());
    },
  });
}
