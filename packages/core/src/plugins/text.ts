import type { TextElement } from '../models/schema';
import { applyTextStyle, getTextStyle, getTogglePatch, isTextToggleOn, type TextStylePatch, type TextToggle } from '../models/text';
import { definePlugin, type EditorPlugin } from '../plugin/types';

/**
 * 文字插件（与渲染器无关）。
 * 正在编辑且选中了部分文字时，样式只作用于选中部分；否则作用于选区内全部文字元素。
 */
export function createTextPlugin(): EditorPlugin {
  return definePlugin({
    name: 'text',
    setup(ctx) {
      const getSelectedTexts = (): TextElement[] => {
        const { document, session } = ctx.getState();
        const page = document.pages.find(p => p.id === session.activePageId);
        return (page?.children ?? []).filter((el): el is TextElement => el.type === 'text' && session.selectionIds.includes(el.id));
      };
      const rangeOf = (id: string) => {
        const editing = ctx.getState().session.overlay?.textEditing;
        return editing?.elementId === id ? editing : null;
      };

      const setTextStyle = (patch: TextStylePatch): boolean => {
        const targets = getSelectedTexts();
        const updates = targets
          .map(el => ({ id: el.id, range: rangeOf(el.id), patch: applyTextStyle(el, patch, rangeOf(el.id)) }))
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
        return targets.length > 0;
      };

      ctx.registerCommand('setTextStyle', setTextStyle);

      // 粗体、斜体、下划线、删除线：全部已开启时关闭，否则全部开启
      ctx.registerCommand('toggleTextStyle', (toggle: TextToggle): boolean => {
        const targets = getSelectedTexts();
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
