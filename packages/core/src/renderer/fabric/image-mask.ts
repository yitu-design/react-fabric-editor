import { Ellipse, FabricImage, Path, Polygon, type FabricObject } from 'fabric';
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

const STROKE_BOUND = '__ydesignMaskStroke';

/**
 * 有蒙版时，矩形描边会被裁切。改为在裁切之后沿蒙版轮廓描边。
 * 裁剪过程中没有 clipPath，描边由裁剪插件在形状裁切之前绘制。
 */
export function bindMaskedImageStroke(img: FabricImage, elementOf: () => ImageElement | undefined): void {
  const state = img as FabricImage & { [STROKE_BOUND]?: boolean };
  if (state[STROKE_BOUND]) return;
  state[STROKE_BOUND] = true;
  const drawObject = img.drawObject.bind(img);
  img.drawObject = (ctx, forClipping, context) => {
    const el = elementOf();
    const geometric = Boolean(el?.mask);
    const stroke = img.stroke;
    const strokeWidth = img.strokeWidth;
    if (geometric && !forClipping) {
      img.stroke = null;
      img.strokeWidth = 0;
    }
    try {
      drawObject(ctx, forClipping, context);
    } finally {
      img.stroke = stroke;
      img.strokeWidth = strokeWidth;
    }
    if (geometric && !forClipping && img.clipPath && el) paintImageStroke(ctx, img, el);
  };

  const toSVG = img.toSVG.bind(img);
  img.toSVG = reviver => {
    const el = elementOf();
    if (!el?.mask) return toSVG(reviver);
    const stroke = img.stroke;
    const strokeWidth = img.strokeWidth;
    img.stroke = null;
    img.strokeWidth = 0;
    try {
      const svg = toSVG(reviver);
      if (!stroke || !strokeWidth) return svg;
      img.stroke = stroke;
      img.strokeWidth = strokeWidth;
      const { path, shift } = imageStrokeSvg(el, img);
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

/** 有蒙版时沿蒙版轮廓居中描边 */
function imageStrokeSvg(el: ImageElement, img: FabricImage): { path: string; shift: string } {
  const mask = el.mask!;
  return {
    path: shapeGeometryToSvgPath(mask, img.width, img.height),
    shift: mask.kind === 'path' ? pathShift(mask, img.width, img.height) : `translate(${-img.width / 2} ${-img.height / 2})`,
  };
}

function strokeImagePath(ctx: CanvasRenderingContext2D, img: FabricImage, path: Path2D, strokeWidth: number): void {
  img._setLineDash(ctx, img.strokeDashArray ?? []);
  img._setStrokeStyles(ctx, img);
  ctx.lineWidth = strokeWidth;
  ctx.stroke(path);
}

/** 沿蒙版轮廓描边。调用时上下文已处于图片局部坐标，且蒙版裁切已经完成 */
export function paintMaskStroke(ctx: CanvasRenderingContext2D, img: FabricImage, mask: ShapeGeometry): void {
  paintImageStroke(ctx, img, { type: 'image', mask } as ImageElement);
}

/** 沿蒙版轮廓做简单描边。无蒙版图片走 Fabric 原生矩形描边，不经过这里 */
export function paintImageStroke(ctx: CanvasRenderingContext2D, img: FabricImage, el: ImageElement): void {
  if (!img.stroke || !img.strokeWidth || !el.mask) return;
  const shape = createMaskPath2D(el.mask, img.width, img.height);
  const fill = img.fill;
  img.fill = null;
  ctx.save();
  try {
    const strokeWidth = img.strokeWidth;
    if (img.strokeUniform) {
      const scaling = img.getObjectScaling();
      const sx = scaling.x || 1;
      const sy = scaling.y || 1;
      ctx.scale(1 / sx, 1 / sy);
      const scaled = new Path2D();
      scaled.addPath(shape, new DOMMatrix().scaleSelf(sx, sy));
      strokeImagePath(ctx, img, scaled, strokeWidth);
    } else {
      strokeImagePath(ctx, img, shape, strokeWidth);
    }
  } finally {
    img.fill = fill;
    ctx.restore();
  }
}
