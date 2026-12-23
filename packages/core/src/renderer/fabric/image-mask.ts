import { Ellipse, Path, Polygon, type FabricObject } from 'fabric';
import type { ImageElement, ShapeGeometry } from '../../models/schema';
import { getPolygonPoints, getStarPoints, shapeGeometryToSvgPath } from '../../models/shapes';

/** 在图片局部坐标系（原点为图片中心）中创建贴合 `width × height` 的蒙版 */
export function createMaskClipPath(mask: ShapeGeometry, width: number, height: number): FabricObject {
  const common = { originX: 'center' as const, originY: 'center' as const, left: 0, top: 0 };
  if (mask.kind === 'ellipse') return new Ellipse({ ...common, rx: width / 2, ry: height / 2 });
  if (mask.kind === 'polygon') return new Polygon(getPolygonPoints(mask.sides, width, height), common);
  if (mask.kind === 'star') return new Polygon(getStarPoints(mask.points, mask.innerRatio, width, height), common);
  const path = new Path(mask.d, common);
  path.set({ scaleX: width / (path.width || 1), scaleY: height / (path.height || 1) });
  return path;
}

/** 图片可见区域：有蒙版时按蒙版裁切 */
export function createImageClipPath(el: ImageElement, width: number, height: number): FabricObject | undefined {
  return el.mask ? createMaskClipPath(el.mask, width, height) : undefined;
}

/** 与 `createMaskClipPath` 形状一致的路径，供裁剪时直接绘制 */
export function createMaskPath2D(mask: ShapeGeometry, width: number, height: number): Path2D {
  const matrix = new DOMMatrix();
  if (mask.kind === 'path') {
    const path = new Path(mask.d);
    matrix.scaleSelf(width / (path.width || 1), height / (path.height || 1)).translateSelf(-path.pathOffset.x, -path.pathOffset.y);
  } else {
    matrix.translateSelf(-width / 2, -height / 2);
  }
  const result = new Path2D();
  result.addPath(new Path2D(shapeGeometryToSvgPath(mask, width, height)), matrix);
  return result;
}
