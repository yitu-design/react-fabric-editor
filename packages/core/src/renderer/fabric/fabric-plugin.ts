import type { Canvas } from 'fabric';
import { definePlugin, type EditorPlugin, type PluginContext } from '../../plugin/types';
import type { FabricRenderer } from './fabric-renderer';

export interface FabricPluginDefinition {
  readonly name: string;
  readonly dependencies?: readonly string[];
  /**
   * 在 Fabric Canvas 挂载完成后触发；支持返回清理函数，在插件卸载或编辑器销毁时自动执行。
   * 适合将现有 Fabric Handler（如描边、裁剪、消除笔、标尺、参考线等）封装为可插拔插件。
   */
  setupCanvas(canvas: Canvas, ctx: PluginContext, renderer: FabricRenderer): void | (() => void);
  /** 可选：在插件安装时（不依赖 DOM 挂载）注册命令或订阅状态 */
  setup?(ctx: PluginContext, renderer: FabricRenderer): void | (() => void);
}

/**
 * 将 Fabric 专属增强能力（含现有 Fabric Handler）封装为标准的 v2 可插拔插件：
 * - 自动声明 `renderer: 'fabric'`，非 Fabric 渲染器下不会误装
 * - 自动衔接 `FabricRenderer.onMount()` 与卸载清理
 */
export function defineFabricPlugin(def: FabricPluginDefinition): EditorPlugin {
  return definePlugin({
    name: def.name,
    dependencies: def.dependencies,
    renderer: 'fabric',
    setup(ctx) {
      const renderer = ctx.getRenderer() as FabricRenderer | null;
      if (!renderer || typeof renderer.onMount !== 'function') {
        throw new Error(`Fabric plugin "${def.name}" requires a FabricRenderer instance`);
      }

      const cleanups: Array<() => void> = [];
      const setupTeardown = def.setup?.(ctx, renderer);
      if (typeof setupTeardown === 'function') {
        cleanups.push(setupTeardown);
      }

      let canvasTeardown: void | (() => void);
      const offMount = renderer.onMount(canvas => {
        canvasTeardown = def.setupCanvas(canvas, ctx, renderer);
        return () => {
          if (typeof canvasTeardown === 'function') {
            canvasTeardown();
            canvasTeardown = undefined;
          }
        };
      });
      cleanups.push(offMount);

      return () => {
        if (typeof canvasTeardown === 'function') {
          canvasTeardown();
          canvasTeardown = undefined;
        }
        for (let i = cleanups.length - 1; i >= 0; i -= 1) {
          cleanups[i]();
        }
      };
    },
  });
}
