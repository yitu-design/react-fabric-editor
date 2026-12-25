import { definePlugin, type EditorPlugin } from '../plugin/types';
import type { GuideLine, RulerColors } from '../store/editor-store';

/**
 * 辅助绘制覆盖层插件（标尺 / 参考线 / 吸附）。
 * 状态保存在 session.overlay 中，绝不进入 document.pages[].children 或导出 JSON。
 */
export function createGuidesPlugin(): EditorPlugin {
  return definePlugin({
    name: 'guides',
    setup(ctx) {
      ctx.setOverlay({ showRuler: false, snapEnabled: true, guides: [] });

      ctx.registerCommand('setRulerVisible', (showRuler: boolean) => {
        ctx.setOverlay({ showRuler });
      });

      ctx.registerCommand('setRulerColors', (rulerColors: Partial<RulerColors>) => {
        ctx.setOverlay({ rulerColors });
      });

      ctx.registerCommand('setSnapEnabled', (snapEnabled: boolean) => {
        ctx.setOverlay({ snapEnabled });
      });

      ctx.registerCommand('addGuide', (guide: GuideLine) => {
        const current = ctx.getState().session.overlay?.guides ?? [];
        ctx.setOverlay({ guides: [...current, guide] });
      });

      ctx.registerCommand('removeGuide', (id: string) => {
        const current = ctx.getState().session.overlay?.guides ?? [];
        ctx.setOverlay({ guides: current.filter(g => g.id !== id) });
      });
    },
  });
}
