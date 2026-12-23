import type { ImageCrop, ImageFilter, Paint } from '../models/schema';
import { definePlugin, type EditorPlugin } from '../plugin/types';

/**
 * Fabric 专用图像效果插件（声明 renderer: 'fabric'）。
 * 只在 FabricRenderer 下安装；所有参数变更均通过统一 transaction 写入文档模型，
 * 不覆盖未涉及的已有效果字段。
 */
export function createFabricEffectsPlugin(): EditorPlugin {
  return definePlugin({
    name: 'fabric-effects',
    renderer: 'fabric',
    setup(ctx) {
      ctx.registerCommand('applyImageCrop', (id: string, crop: ImageCrop) => {
        ctx.transaction(tx => {
          tx.updateElement(id, { crop } as any);
        });
      });

      ctx.registerCommand('applyImageFilters', (id: string, filters: ReadonlyArray<ImageFilter>) => {
        ctx.transaction(tx => {
          tx.updateElement(id, { filters: [...filters] } as any);
        });
      });

      ctx.registerCommand('applyImageStroke', (id: string, stroke: Paint, strokeWidth: number) => {
        const color = typeof stroke === 'string' ? stroke : (stroke.stops[0]?.color ?? '#000000');
        ctx.transaction(tx => {
          tx.updateElement(id, { stroke: color, strokeWidth } as any);
        });
      });
    },
  });
}
