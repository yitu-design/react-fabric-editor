/**
 * 与渲染引擎无关的几何工具，是对齐、分布、组合与渲染共用的唯一几何约定：
 * - 元素中心恒为 (x + width / 2, y + height / 2)
 * - 视觉尺寸为 width * |scaleX| × height * |scaleY|，绕中心缩放与旋转
 * - 斜切顺序与 Fabric 一致：先 skewY，再 skewX，再缩放与翻转
 */
import { foldTextScale } from './text';
import { GEOMETRY_EPSILON, normalizeAngle, type DesignElement, type GroupElement } from './schema';
import type { Point2D } from './shapes';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

type Mat2D = [number, number, number, number, number, number];

type ElementGeometry = Pick<DesignElement, 'x' | 'y' | 'width' | 'height' | 'rotation' | 'scaleX' | 'scaleY'> &
  Partial<Pick<DesignElement, 'skewX' | 'skewY' | 'flipX' | 'flipY'>>;

/** 消除矩阵运算产生的浮点噪声，精度与 GEOMETRY_EPSILON（1e-4）一致 */
export function roundGeometry(value: number): number {
  // 末尾 + 0 用于消除 -0
  return Number(value.toFixed(4)) + 0;
}

const deg = (value: number) => (value * Math.PI) / 180;
const rad = (value: number) => (value * 180) / Math.PI;

function multiply(a: Mat2D, b: Mat2D): Mat2D {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

function apply(m: Mat2D, x: number, y: number): Point2D {
  return { x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] };
}

/** 缩放、翻转与斜切；点变换顺序为 skewY → skewX → scale/flip */
function dimensionsMatrix(el: ElementGeometry): Mat2D {
  const sx = (el.flipX ? -1 : 1) * el.scaleX;
  const sy = (el.flipY ? -1 : 1) * el.scaleY;
  let matrix: Mat2D = [sx, 0, 0, sy, 0, 0];
  if (el.skewX) matrix = multiply(matrix, [1, 0, Math.tan(deg(el.skewX)), 1, 0, 0]);
  if (el.skewY) matrix = multiply(matrix, [1, Math.tan(deg(el.skewY)), 0, 1, 0, 0]);
  return matrix;
}

/** 元素局部坐标（原点为中心）到页面坐标；组内元素传入 parent 时相对组中心 */
export function elementMatrix(el: ElementGeometry, parent?: Pick<GroupElement, 'width' | 'height'>): Mat2D {
  const cx = el.x + el.width / 2 - (parent ? parent.width / 2 : 0);
  const cy = el.y + el.height / 2 - (parent ? parent.height / 2 : 0);
  const angle = deg(el.rotation);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return multiply(multiply([1, 0, 0, 1, cx, cy], [cos, sin, -sin, cos, 0, 0]), dimensionsMatrix(el));
}

/** 与 Fabric `qrDecompose` 相同：分解为平移、旋转、缩放与 skewX，skewY 恒为 0 */
export function decomposeMatrix(m: Mat2D): {
  angle: number;
  scaleX: number;
  scaleY: number;
  skewX: number;
  skewY: number;
  translateX: number;
  translateY: number;
} {
  const angle = Math.atan2(m[1], m[0]);
  const denom = m[0] * m[0] + m[1] * m[1];
  const scaleX = Math.sqrt(denom) || 1;
  const scaleY = (m[0] * m[3] - m[2] * m[1]) / scaleX;
  const skewX = Math.atan2(m[0] * m[2] + m[1] * m[3], denom);
  return {
    angle: rad(angle),
    scaleX,
    scaleY,
    skewX: rad(skewX),
    skewY: 0,
    translateX: m[4] || 0,
    translateY: m[5] || 0,
  };
}

function localCorners(el: Pick<ElementGeometry, 'width' | 'height'>): Array<[number, number]> {
  const hw = el.width / 2;
  const hh = el.height / 2;
  return [
    [-hw, -hh],
    [hw, -hh],
    [hw, hh],
    [-hw, hh],
  ];
}

/** 元素四个角在页面上的位置，顺序为左上、右上、右下、左下（局部坐标，计入旋转、缩放、翻转与斜切） */
export function getElementCorners(el: ElementGeometry): Point2D[] {
  const matrix = elementMatrix(el);
  return localCorners(el).map(([x, y]) => apply(matrix, x, y));
}

/** 元素在页面上的轴对齐包围盒（计入旋转、缩放与斜切，不含描边） */
export function getElementBounds(el: ElementGeometry): Bounds {
  const corners = getElementCorners(el);
  return {
    minX: Math.min(...corners.map(p => p.x)),
    minY: Math.min(...corners.map(p => p.y)),
    maxX: Math.max(...corners.map(p => p.x)),
    maxY: Math.max(...corners.map(p => p.y)),
  };
}

export function unionBounds(list: readonly Bounds[]): Bounds {
  return {
    minX: Math.min(...list.map(b => b.minX)),
    minY: Math.min(...list.map(b => b.minY)),
    maxX: Math.max(...list.map(b => b.maxX)),
    maxY: Math.max(...list.map(b => b.maxY)),
  };
}

function nearlyZero(value: number): boolean {
  return Math.abs(value) < GEOMETRY_EPSILON;
}

function skewPatch(skewX: number): Pick<DesignElement, 'skewX' | 'skewY'> {
  return nearlyZero(skewX) ? { skewX: undefined, skewY: undefined } : { skewX: roundGeometry(skewX), skewY: undefined };
}

/**
 * 沿页面坐标轴镜像元素：以 `axis` 为对称轴（水平翻转为 x 坐标，垂直翻转为 y 坐标）。
 * 镜像会反转旋转方向，因此角度取反并切换对应的翻转标记。
 */
export function mirrorElement(el: DesignElement, direction: 'horizontal' | 'vertical', axis: number): Partial<DesignElement> {
  if (!el.skewX && !el.skewY) {
    const rotation = normalizeAngle(-el.rotation);
    return direction === 'horizontal'
      ? { x: roundGeometry(2 * axis - el.x - el.width), rotation, flipX: !el.flipX }
      : { y: roundGeometry(2 * axis - el.y - el.height), rotation, flipY: !el.flipY };
  }

  const world = elementMatrix(el);
  const mirrored: Mat2D =
    direction === 'horizontal' ? multiply([-1, 0, 0, 1, 2 * axis, 0], world) : multiply([1, 0, 0, -1, 0, 2 * axis], world);
  const flipX = direction === 'horizontal' ? !el.flipX : Boolean(el.flipX);
  const flipY = direction === 'vertical' ? !el.flipY : Boolean(el.flipY);
  const decomposed = decomposeMatrix([
    mirrored[0] * (flipX ? -1 : 1),
    mirrored[1] * (flipX ? -1 : 1),
    mirrored[2] * (flipY ? -1 : 1),
    mirrored[3] * (flipY ? -1 : 1),
    mirrored[4],
    mirrored[5],
  ]);
  let { scaleY } = decomposed;
  let outFlipY = flipY;
  if (scaleY < 0) {
    scaleY = -scaleY;
    outFlipY = !outFlipY;
  }
  return {
    x: roundGeometry(decomposed.translateX - el.width / 2),
    y: roundGeometry(decomposed.translateY - el.height / 2),
    rotation: normalizeAngle(roundGeometry(decomposed.angle)),
    scaleX: decomposed.scaleX,
    scaleY,
    flipX: flipX || undefined,
    flipY: outFlipY || undefined,
    ...skewPatch(decomposed.skewX),
  };
}

/**
 * 改变宽高并保持左上角不动（计入旋转、缩放与斜切）。
 * 元素绕中心旋转，直接修改 width / height 会让旋转后的左上角偏移。
 */
export function resizeFromTopLeft(el: ElementGeometry, width: number, height: number): Pick<DesignElement, 'x' | 'y' | 'width' | 'height'> {
  const topLeft = apply(elementMatrix(el), -el.width / 2, -el.height / 2);
  const next = { ...el, width, height };
  const offset = apply(dimensionsMatrix(next), -width / 2, -height / 2);
  const angle = deg(el.rotation);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const cx = topLeft.x - (offset.x * cos - offset.y * sin);
  const cy = topLeft.y - (offset.x * sin + offset.y * cos);
  return { x: roundGeometry(cx - width / 2), y: roundGeometry(cy - height / 2), width: roundGeometry(width), height: roundGeometry(height) };
}

function detachLine(group: GroupElement, child: DesignElement): DesignElement {
  const matrix = elementMatrix(group);
  const half = ((child.width * Math.abs(child.scaleX)) / 2) * (child.flipX ? -1 : 1);
  const angle = deg(child.rotation);
  const cx = child.x + child.width / 2 - group.width / 2;
  const cy = child.y + child.height / 2 - group.height / 2;
  const dx = half * Math.cos(angle);
  const dy = half * Math.sin(angle);
  const start = apply(matrix, cx - dx, cy - dy);
  const end = apply(matrix, cx + dx, cy + dy);
  const width = Math.max(1, Math.hypot(end.x - start.x, end.y - start.y));
  return {
    ...child,
    x: roundGeometry((start.x + end.x - width) / 2),
    y: roundGeometry((start.y + end.y) / 2),
    width: roundGeometry(width),
    height: 0,
    rotation: normalizeAngle(roundGeometry(rad(Math.atan2(end.y - start.y, end.x - start.x)))),
    scaleX: 1,
    scaleY: 1,
    flipX: undefined,
    flipY: undefined,
    skewX: undefined,
    skewY: undefined,
    opacity: child.opacity * group.opacity,
  } as DesignElement;
}

/** 解组时把组的位移、缩放、旋转、翻转、斜切与透明度折算到子元素，保持画面不变 */
export function detachFromGroup(group: GroupElement, child: DesignElement): DesignElement {
  if (child.type === 'line') return detachLine(group, child);

  const world = multiply(elementMatrix(group), elementMatrix(child, group));
  const flipX = Boolean(child.flipX) !== Boolean(group.flipX);
  const flipY = Boolean(child.flipY) !== Boolean(group.flipY);
  const decomposed = decomposeMatrix([
    world[0] * (flipX ? -1 : 1),
    world[1] * (flipX ? -1 : 1),
    world[2] * (flipY ? -1 : 1),
    world[3] * (flipY ? -1 : 1),
    world[4],
    world[5],
  ]);
  let scaleX = decomposed.scaleX;
  let scaleY = decomposed.scaleY;
  let outFlipY = flipY;
  if (scaleY < 0) {
    scaleY = -scaleY;
    outFlipY = !outFlipY;
  }
  const skewed = !nearlyZero(decomposed.skewX);
  const size =
    child.type === 'text' && !skewed
      ? foldTextScale(child, scaleX, scaleY)
      : child.type === 'group' || skewed
        ? { width: child.width, height: child.height, scaleX, scaleY }
        : { width: child.width, height: child.height, scaleX, scaleY };
  return {
    ...child,
    ...size,
    x: roundGeometry(decomposed.translateX - size.width / 2),
    y: roundGeometry(decomposed.translateY - size.height / 2),
    rotation: normalizeAngle(roundGeometry(decomposed.angle)),
    opacity: child.opacity * group.opacity,
    flipX: flipX || undefined,
    flipY: outFlipY || undefined,
    ...skewPatch(decomposed.skewX),
  } as DesignElement;
}
