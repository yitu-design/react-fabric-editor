import { Ellipse, FabricImage, Path, Polygon, Rect, type FabricObject } from 'fabric';
import { resolveStrokeAlign, type ImageElement, type ShapeGeometry } from '../../models/schema';
import { getPolygonPoints, getStarPoints, shapeGeometryToSvgPath } from '../../models/shapes';
import { roundedRectPath, strokePathAligned } from './stroke-align';

const imageRadius = (el: Pick<ImageElement, 'rx' | 'ry' | 'width' | 'height' | 'scaleX' | 'scaleY'>) => {
  const maxRx = (el.width * (el.scaleX || 1)) / 2;
  const maxRy = (el.height * (el.scaleY || 1)) / 2;
  return {
    rx: Math.max(0, Math.min(el.rx ?? 0, maxRx)),
    ry: Math.max(0, Math.min(el.ry ?? el.rx ?? 0, maxRy)),
  };
};

export function hasImageCornerRadius(el: Pick<ImageElement, 'rx' | 'ry'>): boolean {
  return Boolean(el.rx || el.ry);
}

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

/** 圆角矩形裁切。`rx` / `ry` 为图片局部坐标中的半径 */
export function createRoundedClipPath(width: number, height: number, rx: number, ry: number): Rect {
  return new Rect({
    originX: 'center',
    originY: 'center',
    left: 0,
    top: 0,
    width,
    height,
    rx,
    ry,
  });
}

/**
 * 图片可见区域：蒙版与圆角同时存在时取交集。
 * 文档圆角是页面像素，这里按当前缩放折成图片局部半径。
 */
export function createImageClipPath(el: ImageElement, width: number, height: number, scaleX: number, scaleY: number): FabricObject | undefined {
  const { rx, ry } = imageRadius(el);
  const localRx = rx / (scaleX || 1);
  const localRy = ry / (scaleY || 1);
  const rounded = localRx > 0 || localRy > 0 ? createRoundedClipPath(width, height, localRx, localRy) : undefined;
  const mask = el.mask ? createMaskClipPath(el.mask, width, height) : undefined;
  if (mask && rounded) {
    mask.clipPath = rounded;
    return mask;
  }
  return mask ?? rounded;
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

function imageStrokePath(el: ImageElement, img: FabricImage): Path2D | null {
  if (el.mask) return createMaskPath2D(el.mask, img.width, img.height);
  if (!hasImageCornerRadius(el)) return null;
  const { rx, ry } = imageRadius(el);
  return roundedRectPath(img.width, img.height, rx / (img.scaleX || 1), ry / (img.scaleY || 1));
}

const STROKE_BOUND = '__ydesignMaskStroke';

/**
 * 有蒙版或圆角时，矩形描边会被裁切。改为在裁切之后沿可见轮廓描边。
 * 裁剪过程中没有 clipPath，描边由裁剪插件在形状裁切之前绘制。
 */
export function bindMaskedImageStroke(img: FabricImage, elementOf: () => ImageElement | undefined): void {
  const state = img as FabricImage & { [STROKE_BOUND]?: boolean };
  if (state[STROKE_BOUND]) return;
  state[STROKE_BOUND] = true;
  const drawObject = img.drawObject.bind(img);
  img.drawObject = (ctx, forClipping, context) => {
    const el = elementOf();
    const geometric = Boolean(el && (el.mask || hasImageCornerRadius(el)));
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
    const geometric = Boolean(el && (el.mask || hasImageCornerRadius(el)));
    if (!geometric || !el) return toSVG(reviver);
    const stroke = img.stroke;
    const strokeWidth = img.strokeWidth;
    img.stroke = null;
    img.strokeWidth = 0;
    try {
      const svg = toSVG(reviver);
      if (!stroke || !strokeWidth) return svg;
      img.stroke = stroke;
      img.strokeWidth = strokeWidth;
      const path = el.mask
        ? shapeGeometryToSvgPath(el.mask, img.width, img.height)
        : roundedRectSvgPath(img.width, img.height, (el.rx ?? 0) / (img.scaleX || 1), (el.ry ?? el.rx ?? 0) / (img.scaleY || 1));
      const shift = el.mask?.kind === 'path' ? pathShift(el.mask, img.width, img.height) : `translate(${-img.width / 2} ${-img.height / 2})`;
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

function roundedRectSvgPath(width: number, height: number, rx: number, ry: number): string {
  const radiusX = Math.min(rx, width / 2);
  const radiusY = Math.min(ry, height / 2);
  if (!radiusX && !radiusY) return `M 0 0 H ${width} V ${height} H 0 Z`;
  return `M ${radiusX} 0 H ${width - radiusX} Q ${width} 0 ${width} ${radiusY} V ${height - radiusY} Q ${width} ${height} ${width - radiusX} ${height} H ${radiusX} Q 0 ${height} 0 ${height - radiusY} V ${radiusY} Q 0 0 ${radiusX} 0 Z`;
}

function pathShift(mask: Extract<ShapeGeometry, { kind: 'path' }>, width: number, height: number): string {
  const path = new Path(mask.d);
  const sx = width / (path.width || 1);
  const sy = height / (path.height || 1);
  return `translate(${-path.pathOffset.x * sx} ${-path.pathOffset.y * sy}) scale(${sx} ${sy})`;
}

/** 沿蒙版轮廓描边。调用时上下文已处于图片局部坐标，且蒙版裁切已经完成 */
export function paintMaskStroke(ctx: CanvasRenderingContext2D, img: FabricImage, mask: ShapeGeometry): void {
  paintImageStroke(ctx, img, { type: 'image', mask, strokeAlign: undefined } as ImageElement);
}

/** 沿蒙版或圆角轮廓描边。外部描边画完后重绘图片，盖住伸进画面的一半 */
export function paintImageStroke(
  ctx: CanvasRenderingContext2D,
  img: FabricImage,
  el: ImageElement,
  options: { coverInside?: boolean } = {}
): void {
  if (!img.stroke || !img.strokeWidth) return;
  const shape = imageStrokePath(el, img);
  if (!shape) return;
  const align = resolveStrokeAlign(el);
  const fill = img.fill;
  img.fill = null;
  ctx.save();
  try {
    if (img.strokeUniform) {
      const scaling = img.getObjectScaling();
      ctx.scale(1 / (scaling.x || 1), 1 / (scaling.y || 1));
      const scaled = new Path2D();
      scaled.addPath(shape, new DOMMatrix().scaleSelf(scaling.x || 1, scaling.y || 1));
      strokePathAligned(ctx, img, scaled, align);
    } else {
      strokePathAligned(ctx, img, shape, align);
    }
  } finally {
    img.fill = fill;
    ctx.restore();
  }
  if (align === 'outside' && options.coverInside !== false) {
    // 重绘必须继续裁在可见形状内，否则圆角四角会被矩形原图盖回去
    ctx.save();
    ctx.clip(shape);
    if (el.mask && hasImageCornerRadius(el)) {
      const { rx, ry } = imageRadius(el);
      ctx.clip(roundedRectPath(img.width, img.height, rx / (img.scaleX || 1), ry / (img.scaleY || 1)));
    }
    img._renderFill(ctx);
    ctx.restore();
  }
}
