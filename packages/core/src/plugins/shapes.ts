import { createLine, type LineProps } from '../models/line';
import { createShapeElement, type DesignElement, type ShapeElement, type ShapeGeometry } from '../models/schema';
import { patchShapeGeometry, type ShapeGeometryPatch } from '../models/shapes';
import { resolveSelectionPatches } from '../models/style';
import { definePlugin, type EditorPlugin } from '../plugin/types';

/** 图形插件（与渲染器无关）：添加、替换图形与直线，调整边数、角数、内径比。锁定元素不参与修改 */
export function createShapesPlugin(): EditorPlugin {
  return definePlugin({
    name: 'shapes',
    setup(ctx) {
      ctx.registerCommand('addShape', (props: Partial<ShapeElement> & Pick<ShapeElement, 'id' | 'geometry'>) => {
        ctx.transaction(tx => tx.addElement(createShapeElement(props)));
      });

      // 可用 start / end 两个端点创建，也可直接给出元素字段
      ctx.registerCommand('addLine', (props: LineProps) => {
        ctx.transaction(tx => tx.addElement(createLine(props)));
      });

      const isShape = (el: DesignElement): el is ShapeElement => el.type === 'shape';

      // 替换选中图形的几何（保留位置、尺寸、旋转与全部样式），包括组内图形
      ctx.registerCommand('replaceShape', (geometry: ShapeGeometry) => {
        const updates = resolveSelectionPatches(ctx.getState(), el =>
          isShape(el) && JSON.stringify(el.geometry) !== JSON.stringify(geometry) ? { geometry } : null
        );
        if (updates.length === 0) return;
        ctx.transaction(tx => {
          for (const { id, patch } of updates) tx.updateElement(id, patch);
        });
      });

      // 调整选中图形的参数；只作用于具有该参数的图形，连续调整合并为一条历史
      ctx.registerCommand('updateShapeGeometry', (patch: ShapeGeometryPatch) => {
        const updates = resolveSelectionPatches(ctx.getState(), el => {
          const geometry = isShape(el) ? patchShapeGeometry(el.geometry, patch) : null;
          return geometry && { geometry };
        });
        if (updates.length === 0) return;
        ctx.transaction(
          tx => {
            for (const update of updates) tx.updateElement(update.id, update.patch);
          },
          { mergeKey: `geometry:${Object.keys(patch).sort().join('+')}:${updates.map(u => u.id).join(',')}` }
        );
      });

      // 交换直线两端的端点样式
      ctx.registerCommand('swapLineMarkers', () => {
        const updates = resolveSelectionPatches(ctx.getState(), el =>
          el.type === 'line' ? { startMarker: el.endMarker ?? 'none', endMarker: el.startMarker ?? 'none' } : null
        );
        if (updates.length === 0) return;
        ctx.transaction(tx => {
          for (const { id, patch } of updates) tx.updateElement(id, patch);
        });
      });

      // 为选区内未锁定的图片（包括组内图片）设置或移除蒙版形状（传 null 移除）
      ctx.registerCommand('setImageMask', (mask: ShapeGeometry | null) => {
        const updates = resolveSelectionPatches(ctx.getState(), el =>
          el.type === 'image' && JSON.stringify(el.mask) !== JSON.stringify(mask ?? undefined) ? { mask: mask ?? undefined } : null
        );
        if (updates.length === 0) return;
        ctx.transaction(tx => {
          for (const { id, patch } of updates) tx.updateElement(id, patch);
        });
      });
    },
  });
}
