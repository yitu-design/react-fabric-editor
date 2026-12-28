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

/** 图形参数的取值范围，命令与 UI 共用 */
export const SHAPE_PARAM_RANGE = {
  sides: { min: 3, max: 20 },
  points: { min: 3, max: 20 },
  innerRatio: { min: 0.1, max: 0.95 },
} as const;

export interface ShapeGeometryPatch {
  sides?: number;
  points?: number;
  innerRatio?: number;
}

/** 合并参数并限制到有效范围；图形没有这些参数或没有变化时返回 null */
export function patchShapeGeometry(geometry: ShapeGeometry, patch: ShapeGeometryPatch): ShapeGeometry | null {
  const next: Record<string, unknown> = { ...geometry };
  let changed = false;
  for (const key of ['sides', 'points', 'innerRatio'] as const) {
    const value = patch[key];
    if (typeof value !== 'number' || !Number.isFinite(value) || !(key in geometry)) continue;
    const { min, max } = SHAPE_PARAM_RANGE[key];
    const clamped = Math.max(min, Math.min(max, key === 'innerRatio' ? Number(value.toFixed(3)) : Math.round(value)));
    if (clamped !== next[key]) changed = true;
    next[key] = clamped;
  }
  return changed ? (next as unknown as ShapeGeometry) : null;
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

/** 由首个内顶点的目标位置反推内径比。包围盒会随内径变化，没有统一的解析式，直接取最近的候选值 */
export function getStarInnerRatio(points: number, width: number, height: number, target: Point2D): number {
  const { min, max } = SHAPE_PARAM_RANGE.innerRatio;
  let best: number = min;
  let bestDistance = Infinity;
  for (let ratio: number = min; ratio <= max + 1e-9; ratio += 0.01) {
    const vertex = getStarPoints(points, ratio, width, height)[1];
    const distance = Math.hypot(vertex.x - target.x, vertex.y - target.y);
    if (distance < bestDistance) {
      best = ratio;
      bestDistance = distance;
    }
  }
  return Number(best.toFixed(2));
}

export type PathCommand = [string, ...number[]];

/**
 * 将绝对坐标的 M/L/C/Q/Z 路径平移到以 (0, 0) 为左上角，使其与 viewBox 对应。
 * Fabric 序列化的 path 数组只含这几种命令；遇到其他命令时原样返回。
 */
export function movePathToOrigin(commands: readonly PathCommand[]): PathCommand[] {
  const xs: number[] = [];
  const ys: number[] = [];
  let cx = 0;
  let cy = 0;
  const axisExtremes = (p: number[], out: number[]) => {
    out.push(p[0], p[p.length - 1]);
    const at = (t: number) =>
      p.length === 3
        ? (1 - t) ** 2 * p[0] + 2 * (1 - t) * t * p[1] + t * t * p[2]
        : (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3];
    // 导数为零处即极值点，二次与三次曲线统一写成 a·t² + b·t + c = 0
    const [a, b, c] =
      p.length === 3
        ? [0, p[0] - 2 * p[1] + p[2], p[1] - p[0]]
        : [-p[0] + 3 * p[1] - 3 * p[2] + p[3], 2 * (p[0] - 2 * p[1] + p[2]), p[1] - p[0]];
    const root = Math.sqrt(b * b - 4 * a * c);
    const ts = Math.abs(a) < 1e-9 ? [-c / b] : [(-b + root) / (2 * a), (-b - root) / (2 * a)];
    for (const t of ts) if (t > 0 && t < 1) out.push(at(t));
  };

  for (const command of commands) {
    if (!Array.isArray(command)) return [...commands];
    const [name, ...v] = command;
    if (name === 'Z' || name === 'z') continue;
    if ((name === 'M' || name === 'L') && v.length === 2) {
      xs.push(v[0]);
      ys.push(v[1]);
    } else if ((name === 'C' && v.length === 6) || (name === 'Q' && v.length === 4)) {
      axisExtremes([cx, ...v.filter((_, i) => i % 2 === 0)], xs);
      axisExtremes([cy, ...v.filter((_, i) => i % 2 === 1)], ys);
    } else {
      return [...commands];
    }
    cx = v[v.length - 2];
    cy = v[v.length - 1];
  }
  if (xs.length === 0) return [...commands];

  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return [...commands];
  const shift = (value: number, i: number) => Number((value - (i % 2 === 0 ? minX : minY)).toFixed(4));
  return commands.map(([name, ...v]) => [name, ...v.map(shift)] as PathCommand);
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
