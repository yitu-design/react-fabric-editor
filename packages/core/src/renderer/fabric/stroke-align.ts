import { Ellipse, Path, Point, Polygon, Rect, type FabricObject } from 'fabric';
import type { StrokeAlign } from '../../models/schema';

const ALIGN_KEY = '__ydesignStrokeAlign';
const BOUND_KEY = '__ydesignStrokeAlignBound';
const BOX_KEY = '__ydesignStrokeBox';

type AlignObject = FabricObject & {
  [ALIGN_KEY]?: StrokeAlign;
  [BOUND_KEY]?: boolean;
  [BOX_KEY]?: boolean;
};

/** 把文档圆角画成与 Fabric Rect 相同的路径，供裁切和描边共用 */
export function addRoundedRectPath(path: Path2D, x: number, y: number, w: number, h: number, rx: number, ry: number): void {
  const radiusX = rx ? Math.min(rx, w / 2) : 0;
  const radiusY = ry ? Math.min(ry, h / 2) : 0;
  const rounded = radiusX !== 0 || radiusY !== 0;
  path.moveTo(x + radiusX, y);
  path.lineTo(x + w - radiusX, y);
  if (rounded) path.bezierCurveTo(x + w - 0.4477152502 * radiusX, y, x + w, y + 0.4477152502 * radiusY, x + w, y + radiusY);
  path.lineTo(x + w, y + h - radiusY);
  if (rounded) path.bezierCurveTo(x + w, y + h - 0.4477152502 * radiusY, x + w - 0.4477152502 * radiusX, y + h, x + w - radiusX, y + h);
  path.lineTo(x + radiusX, y + h);
  if (rounded) path.bezierCurveTo(x + 0.4477152502 * radiusX, y + h, x, y + h - 0.4477152502 * radiusY, x, y + h - radiusY);
  path.lineTo(x, y + radiusY);
  if (rounded) path.bezierCurveTo(x, y + 0.4477152502 * radiusY, x + 0.4477152502 * radiusX, y, x + radiusX, y);
  path.closePath();
}

export function roundedRectPath(width: number, height: number, rx: number, ry: number): Path2D {
  const path = new Path2D();
  addRoundedRectPath(path, -width / 2, -height / 2, width, height, rx, ry);
  return path;
}

function objectPath(obj: FabricObject): Path2D | null {
  const path = new Path2D();
  if (obj instanceof Rect) {
    addRoundedRectPath(path, -obj.width / 2, -obj.height / 2, obj.width, obj.height, obj.rx, obj.ry);
    return path;
  }
  if (obj instanceof Ellipse) {
    path.ellipse(0, 0, obj.rx, obj.ry, 0, 0, Math.PI * 2);
    return path;
  }
  if (obj instanceof Polygon) {
    const { points, pathOffset } = obj;
    if (!points.length) return null;
    path.moveTo(points[0].x - pathOffset.x, points[0].y - pathOffset.y);
    for (let i = 1; i < points.length; i++) path.lineTo(points[i].x - pathOffset.x, points[i].y - pathOffset.y);
    path.closePath();
    return path;
  }
  if (obj instanceof Path) {
    const { pathOffset } = obj;
    for (const segment of obj.path) {
      const [command, ...args] = segment as [string, ...number[]];
      if (command === 'M') path.moveTo(args[0] - pathOffset.x, args[1] - pathOffset.y);
      else if (command === 'L') path.lineTo(args[0] - pathOffset.x, args[1] - pathOffset.y);
      else if (command === 'C') path.bezierCurveTo(args[0] - pathOffset.x, args[1] - pathOffset.y, args[2] - pathOffset.x, args[3] - pathOffset.y, args[4] - pathOffset.x, args[5] - pathOffset.y);
      else if (command === 'Q') path.quadraticCurveTo(args[0] - pathOffset.x, args[1] - pathOffset.y, args[2] - pathOffset.x, args[3] - pathOffset.y);
      else if (command === 'Z' || command === 'z') path.closePath();
    }
    return path;
  }
  return null;
}

function scalePath(path: Path2D, sx: number, sy: number): Path2D {
  if (sx === 1 && sy === 1) return path;
  const scaled = new Path2D();
  scaled.addPath(path, new DOMMatrix().scaleSelf(sx, sy));
  return scaled;
}

/** 按内部 / 居中 / 外部描一条封闭路径。调用前需已设置 stroke 样式 */
export function strokePathAligned(
  ctx: CanvasRenderingContext2D,
  obj: FabricObject,
  path: Path2D,
  align: StrokeAlign,
  strokeWidth = obj.strokeWidth
): void {
  if (!obj.stroke || !strokeWidth) return;
  obj._setLineDash(ctx, obj.strokeDashArray ?? []);
  obj._setStrokeStyles(ctx, obj);
  if (align === 'center') {
    ctx.lineWidth = strokeWidth;
    ctx.stroke(path);
    return;
  }
  ctx.save();
  if (align === 'inside') ctx.clip(path);
  ctx.lineWidth = strokeWidth * 2;
  ctx.stroke(path);
  ctx.restore();
}

/** 用填充盖住描边伸进轮廓内的一半，得到外部描边 */
export function coverStrokeInside(ctx: CanvasRenderingContext2D, obj: FabricObject, path: Path2D): void {
  if (!obj.fill) return;
  ctx.save();
  obj._setFillStyles(ctx, obj);
  if (obj.fillRule === 'evenodd') ctx.fill(path, 'evenodd');
  else ctx.fill(path);
  ctx.restore();
}

export function setObjectStrokeAlign(obj: FabricObject, align: StrokeAlign): void {
  const state = obj as AlignObject;
  if (state[ALIGN_KEY] === align) return;
  state[ALIGN_KEY] = align;
  obj.dirty = true;
}

export function getObjectStrokeAlign(obj: FabricObject): StrokeAlign {
  return (obj as AlignObject)[ALIGN_KEY] ?? 'center';
}

/**
 * 控制器框始终等于元素几何。描边只画在框的内部、中线或外部，
 * 不把 strokeWidth 计入包围盒，否则外部/内部/居中都会相对选框错位。
 */
export function bindStrokeGeometryBox(obj: FabricObject): void {
  const state = obj as AlignObject;
  if (state[BOX_KEY]) return;
  state[BOX_KEY] = true;
  const target = obj as FabricObject & {
    isStrokeAccountedForInDimensions: () => boolean;
    _getTransformedDimensions: (options?: Record<string, unknown>) => Point;
    _getNonTransformedDimensions: () => Point;
    _getCacheCanvasDimensions: () => { width: number; height: number; x: number; y: number; zoomX: number; zoomY: number };
  };
  target.isStrokeAccountedForInDimensions = () => true;
  const originalDims = target._getTransformedDimensions.bind(target);
  target._getTransformedDimensions = (options = {}) => originalDims({ ...options, strokeWidth: 0 });
  target._getNonTransformedDimensions = () => new Point(obj.width, obj.height);
  const originalCache = target._getCacheCanvasDimensions.bind(target);
  target._getCacheCanvasDimensions = () => {
    const dims = originalCache();
    const stroke = obj.stroke && obj.strokeWidth ? obj.strokeWidth : 0;
    if (!stroke) return dims;
    // 缓存尺寸是画布像素。描边宽度是文档像素，要乘上 zoom × retina，否则外角会被缓存裁成直角
    const scaling = obj.getObjectScaling();
    const total = obj.getTotalObjectScaling();
    const zx = scaling.x ? total.x / scaling.x : 1;
    const zy = scaling.y ? total.y / scaling.y : 1;
    const padX = Math.ceil(stroke * zx * 2 + 4);
    const padY = Math.ceil(stroke * zy * 2 + 4);
    return { ...dims, width: dims.width + padX, height: dims.height + padY, x: dims.x + padX, y: dims.y + padY };
  };
}

/** 矩形和图形的内部 / 外部描边；居中时走 Fabric 默认绘制 */
export function bindStrokeAlign(obj: FabricObject): void {
  const state = obj as AlignObject;
  if (state[BOUND_KEY]) return;
  state[BOUND_KEY] = true;
  const original = obj._renderStroke.bind(obj);
  obj._renderStroke = (ctx: CanvasRenderingContext2D) => {
    const align = getObjectStrokeAlign(obj);
    if (align === 'center' || !obj.stroke || !obj.strokeWidth) {
      original(ctx);
      return;
    }
    const path = objectPath(obj);
    if (!path) {
      original(ctx);
      return;
    }
    if (obj.shadow && !obj.shadow.affectStroke) obj._removeShadow(ctx);
    ctx.save();
    let drawPath = path;
    if (obj.strokeUniform) {
      const scaling = obj.getObjectScaling();
      const sx = scaling.x || 1;
      const sy = scaling.y || 1;
      ctx.scale(1 / sx, 1 / sy);
      drawPath = scalePath(path, sx, sy);
    }
    strokePathAligned(ctx, obj, drawPath, align);
    ctx.restore();
    if (align === 'outside') coverStrokeInside(ctx, obj, path);
  };
}
