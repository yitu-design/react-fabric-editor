import { Ellipse, FabricImage, Path, Polygon, type FabricObject } from 'fabric';
import type { ShapeGeometry } from '../../models/schema';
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

const STROKE_BOUND = '__ydesignMaskStroke';

/**
 * 有蒙版时，矩形描边会被蒙版裁掉。改为在蒙版裁切之后沿形状轮廓描边，描边完整露在形状外侧。
 * 裁剪过程中没有 clipPath，描边由裁剪插件在形状裁切之前绘制。
 */
export function bindMaskedImageStroke(img: FabricImage, maskOf: () => ShapeGeometry | undefined): void {
  const state = img as FabricImage & { [STROKE_BOUND]?: boolean };
  if (state[STROKE_BOUND]) return;
  state[STROKE_BOUND] = true;
  const drawObject = img.drawObject.bind(img);
  img.drawObject = (ctx, forClipping, context) => {
    const mask = maskOf();
    const stroke = img.stroke;
    const strokeWidth = img.strokeWidth;
    if (mask && !forClipping) {
      img.stroke = null;
      img.strokeWidth = 0;
    }
    try {
      drawObject(ctx, forClipping, context);
    } finally {
      img.stroke = stroke;
      img.strokeWidth = strokeWidth;
    }
    if (mask && !forClipping && img.clipPath) paintMaskStroke(ctx, img, mask);
  };

  // clip-path 加在对象的 <g> 上；描边若写进 _toSVG，外半边会被蒙版裁掉
  const toSVG = img.toSVG.bind(img);
  img.toSVG = reviver => {
    const mask = maskOf();
    if (!mask) return toSVG(reviver);
    const stroke = img.stroke;
    const strokeWidth = img.strokeWidth;
    img.stroke = null;
    img.strokeWidth = 0;
    try {
      const svg = toSVG(reviver);
      if (!stroke || !strokeWidth) return svg;
      img.stroke = stroke;
      img.strokeWidth = strokeWidth;
      const path = shapeGeometryToSvgPath(mask, img.width, img.height);
      const shift = mask.kind === 'path' ? pathShift(mask, img.width, img.height) : `translate(${-img.width / 2} ${-img.height / 2})`;
      const fill = img.fill;
      img.fill = null;
      const style = img.getSvgStyles();
      img.fill = fill;
      const vectorEffect = img.strokeUniform ? ' vector-effect="non-scaling-stroke"' : '';
      return `${svg}<g ${img.getSvgTransform(false)}>\n<path d="${path}" transform="${shift}" style="${style}" fill="none"${vectorEffect} />\n</g>\n`;
    } finally {
      img.stroke = stroke;
      img.strokeWidth = strokeWidth;
    }
  };
}

function pathShift(mask: Extract<ShapeGeometry, { kind: 'path' }>, width: number, height: number): string {
  const path = new Path(mask.d);
  const sx = width / (path.width || 1);
  const sy = height / (path.height || 1);
  return `translate(${-path.pathOffset.x * sx} ${-path.pathOffset.y * sy}) scale(${sx} ${sy})`;
}

/** 沿蒙版轮廓描边。调用时上下文已处于图片局部坐标，且蒙版裁切已经完成 */
export function paintMaskStroke(ctx: CanvasRenderingContext2D, img: FabricImage, mask: ShapeGeometry): void {
  if (!img.stroke || !img.strokeWidth) return;
  const shape = createMaskPath2D(mask, img.width, img.height);
  ctx.save();
  if (img.strokeUniform) {
    const scaling = img.getObjectScaling();
    ctx.scale(1 / (scaling.x || 1), 1 / (scaling.y || 1));
    const scaled = new Path2D();
    scaled.addPath(shape, new DOMMatrix().scaleSelf(scaling.x || 1, scaling.y || 1));
    strokePath(ctx, img, scaled);
  } else {
    strokePath(ctx, img, shape);
  }
  ctx.restore();
}

function strokePath(ctx: CanvasRenderingContext2D, img: FabricImage, shape: Path2D): void {
  img._setLineDash(ctx, img.strokeDashArray ?? []);
  img._setStrokeStyles(ctx, img);
  ctx.stroke(shape);
}
