import type { ImageCrop, ImageFilter, Paint } from '../models/schema';
import { resolveSelectionPatches } from '../models/style';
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

      const updateSelectedFilters = (update: (filters: readonly ImageFilter[]) => ImageFilter[], mergeKey?: string) => {
        const updates = resolveSelectionPatches(ctx.getState(), el => {
          if (el.type !== 'image') return null;
          const previous = el.filters ?? [];
          const filters = update(previous);
          return JSON.stringify(filters) === JSON.stringify(previous) ? null : { filters };
        });
        if (updates.length === 0) return;
        ctx.transaction(
          tx => {
            for (const { id, patch } of updates) tx.updateElement(id, patch);
          },
          mergeKey ? { mergeKey: `${mergeKey}:${updates.map(item => item.id).join(',')}` } : undefined
        );
      };

      // 同类滤镜原位合并参数，保留其他滤镜、顺序和扩展字段
      ctx.registerCommand('setImageFilter', (filter: ImageFilter) => {
        updateSelectedFilters(
          filters =>
            filters.some(item => item.type === filter.type)
              ? filters.map(item => (item.type === filter.type ? { ...item, ...filter } : item))
              : [...filters, { ...filter }],
          `filter:${filter.type}`
        );
      });

      ctx.registerCommand('removeImageFilter', (type: string) => {
        updateSelectedFilters(filters => filters.filter(item => item.type !== type));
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
