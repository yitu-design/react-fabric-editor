import { createLine, type LineProps } from '../models/line';
import { createShapeElement, type DesignElement, type ImageElement, type LineElement, type ShapeElement, type ShapeGeometry } from '../models/schema';
import { patchShapeGeometry, type ShapeGeometryPatch } from '../models/shapes';
import { definePlugin, type EditorPlugin } from '../plugin/types';

/** 图形插件（与渲染器无关）：添加、替换图形与直线，调整边数、角数、内径比。锁定元素不参与修改 */
export function createShapesPlugin(): EditorPlugin {
  return definePlugin({
    name: 'shapes',
    setup(ctx) {
      const getTargets = (): ShapeElement[] => {
        const { document, session } = ctx.getState();
        const ids = new Set(session.selectionIds);
        const page = document.pages.find(p => p.id === session.activePageId);
        return (page?.children ?? []).filter((el): el is ShapeElement => ids.has(el.id) && el.type === 'shape' && !el.locked);
      };

      ctx.registerCommand('addShape', (props: Partial<ShapeElement> & Pick<ShapeElement, 'id' | 'geometry'>) => {
        ctx.transaction(tx => tx.addElement(createShapeElement(props)));
      });

      // 可用 start / end 两个端点创建，也可直接给出元素字段
      ctx.registerCommand('addLine', (props: LineProps) => {
        ctx.transaction(tx => tx.addElement(createLine(props)));
      });

      // 替换选中图形的几何（保留位置、尺寸、旋转与全部样式）
      ctx.registerCommand('replaceShape', (geometry: ShapeGeometry) => {
        const targets = getTargets();
        if (targets.length === 0) return;
        ctx.transaction(tx => {
          for (const el of targets) tx.updateElement(el.id, { geometry } as Partial<DesignElement>);
        });
      });

      // 调整选中图形的参数；只作用于具有该参数的图形，连续调整合并为一条历史
      ctx.registerCommand('updateShapeGeometry', (patch: ShapeGeometryPatch) => {
        const updates = getTargets().flatMap(el => {
          const geometry = patchShapeGeometry(el.geometry, patch);
          return geometry ? [{ id: el.id, geometry }] : [];
        });
        if (updates.length === 0) return;
        ctx.transaction(
          tx => {
            for (const { id, geometry } of updates) tx.updateElement(id, { geometry } as Partial<DesignElement>);
          },
          { mergeKey: `geometry:${Object.keys(patch).sort().join('+')}:${updates.map(u => u.id).join(',')}` }
        );
      });

      // 交换直线两端的端点样式
      ctx.registerCommand('swapLineMarkers', () => {
        const { document, session } = ctx.getState();
        const page = document.pages.find(p => p.id === session.activePageId);
        const lines = (page?.children ?? []).filter(
          (el): el is LineElement => el.type === 'line' && !el.locked && session.selectionIds.includes(el.id)
        );
        if (lines.length === 0) return;
        ctx.transaction(tx => {
          for (const el of lines) {
            tx.updateElement(el.id, { startMarker: el.endMarker ?? 'none', endMarker: el.startMarker ?? 'none' } as Partial<DesignElement>);
          }
        });
      });

      // 为选中的未锁定图片设置或移除蒙版形状（传 null 移除）
      ctx.registerCommand('setImageMask', (mask: ShapeGeometry | null) => {
        const { document, session } = ctx.getState();
        const page = document.pages.find(p => p.id === session.activePageId);
        const images = (page?.children ?? []).filter(
          (el): el is ImageElement => el.type === 'image' && !el.locked && session.selectionIds.includes(el.id)
        );
        if (images.length === 0) return;
        ctx.transaction(tx => {
          for (const el of images) {
            tx.updateElement(el.id, { mask: mask ?? undefined } as Partial<DesignElement>);
          }
        });
      });
    },
  });
}
