import type { ShapeGeometry } from './schema';

export interface Point2D {
  x: number;
  y: number;
}

export interface ShapePreset {
  id: string;
  name: string;
  geometry: ShapeGeometry;
  /** 默认宽高比（宽 / 高），插入时用于决定初始尺寸 */
  aspect?: number;
}

/** 将点集线性映射到 [0, width] × [0, height]，使图形严格贴合包围盒 */
function fitPointsToBox(points: Point2D[], width: number, height: number): Point2D[] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  return points.map(p => ({
    x: ((p.x - minX) / spanX) * width,
    y: ((p.y - minY) / spanY) * height,
  }));
}

/** 生成正多边形顶点（严格贴合 [0, width] × [0, height]，顶点朝上） */
export function getPolygonPoints(sides: number, width: number, height: number): Point2D[] {
  const count = Math.max(3, Math.round(sides));
  const step = (2 * Math.PI) / count;
  const raw: Point2D[] = [];
  for (let i = 0; i < count; i++) {
    const angle = i * step;
    raw.push({ x: Math.sin(angle), y: -Math.cos(angle) });
  }
  return fitPointsToBox(raw, width, height);
}

/** 生成星形顶点（严格贴合 [0, width] × [0, height]，外顶点朝上） */
export function getStarPoints(points: number, innerRatio: number, width: number, height: number): Point2D[] {
  const count = Math.max(3, Math.round(points));
  const ratio = Math.max(0.1, Math.min(0.95, innerRatio));
  const step = Math.PI / count;
  const raw: Point2D[] = [];
  for (let i = 0; i < count * 2; i++) {
    const r = i % 2 === 0 ? 1 : ratio;
    const angle = i * step;
    raw.push({ x: r * Math.sin(angle), y: -r * Math.cos(angle) });
  }
  return fitPointsToBox(raw, width, height);
}

const pointsToPath = (pts: Point2D[]) =>
  pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${Number(p.x.toFixed(2))} ${Number(p.y.toFixed(2))}`).join(' ') + ' Z';

/** 将图形几何转为指定尺寸内的 SVG path 字符串（用于预览与导出） */
export function shapeGeometryToSvgPath(geometry: ShapeGeometry, width: number, height: number): string {
  if (geometry.kind === 'ellipse') {
    const rx = width / 2;
    const ry = height / 2;
    return `M ${rx} ${ry} m -${rx}, 0 a ${rx},${ry} 0 1,0 ${width},0 a ${rx},${ry} 0 1,0 -${width},0 Z`;
  }
  if (geometry.kind === 'polygon') return pointsToPath(getPolygonPoints(geometry.sides, width, height));
  if (geometry.kind === 'star') return pointsToPath(getStarPoints(geometry.points, geometry.innerRatio, width, height));
  return geometry.d;
}

/** 预览用 viewBox：path 使用自身 viewBox，参数化图形使用 100×100 */
export function getShapePreview(geometry: ShapeGeometry): { viewBox: [number, number]; d: string } {
  if (geometry.kind === 'path') return { viewBox: geometry.viewBox, d: geometry.d };
  return { viewBox: [100, 100], d: shapeGeometryToSvgPath(geometry, 100, 100) };
}

/** 内置常用形状预设（纯数据，业务可按同样结构扩展） */
export const SHAPE_PRESETS: readonly ShapePreset[] = [
  { id: 'circle', name: '圆形', geometry: { kind: 'ellipse' }, aspect: 1 },
  { id: 'ellipse', name: '椭圆', geometry: { kind: 'ellipse' }, aspect: 1.5 },
  { id: 'triangle', name: '三角形', geometry: { kind: 'polygon', sides: 3 }, aspect: 1 },
  { id: 'diamond', name: '菱形', geometry: { kind: 'polygon', sides: 4 }, aspect: 1 },
  { id: 'pentagon', name: '五边形', geometry: { kind: 'polygon', sides: 5 }, aspect: 1 },
  { id: 'hexagon', name: '六边形', geometry: { kind: 'polygon', sides: 6 }, aspect: 1 },
  { id: 'star', name: '五角星', geometry: { kind: 'star', points: 5, innerRatio: 0.45 }, aspect: 1 },
  {
    id: 'arrow-right',
    name: '右箭头',
    geometry: {
      kind: 'path',
      viewBox: [200, 140],
      d: 'M 0 40 L 120 40 L 120 0 L 200 70 L 120 140 L 120 100 L 0 100 Z',
    },
    aspect: 200 / 140,
  },
  {
    id: 'speech-bubble',
    name: '对话气泡',
    geometry: {
      kind: 'path',
      viewBox: [200, 180],
      d: 'M 20 0 H 180 A 20 20 0 0 1 200 20 V 120 A 20 20 0 0 1 180 140 H 120 L 100 180 L 80 140 H 20 A 20 20 0 0 1 0 120 V 20 A 20 20 0 0 1 20 0 Z',
    },
    aspect: 200 / 180,
  },
];
