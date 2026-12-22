/**
 * 与渲染引擎无关的几何工具，是对齐、分布、组合与渲染共用的唯一几何约定：
 * - 元素中心恒为 (x + width / 2, y + height / 2)
 * - 视觉尺寸为 width * |scaleX| × height * |scaleY|，绕中心缩放与旋转
 */
import { foldTextScale } from './text';
import { normalizeAngle, type DesignElement, type GroupElement } from './schema';

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

type ElementGeometry = Pick<DesignElement, 'x' | 'y' | 'width' | 'height' | 'rotation' | 'scaleX' | 'scaleY'>;

/** 消除矩阵运算产生的浮点噪声，精度与 GEOMETRY_EPSILON（1e-4）一致 */
export function roundGeometry(value: number): number {
  // 末尾 + 0 用于消除 -0
  return Number(value.toFixed(4)) + 0;
}

/** 元素在页面上的轴对齐包围盒（计入旋转与缩放，不含描边） */
export function getElementBounds(el: ElementGeometry): Bounds {
  const rad = (el.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const width = el.width * Math.abs(el.scaleX);
  const height = el.height * Math.abs(el.scaleY);
  const halfW = (width * cos + height * sin) / 2;
  const halfH = (width * sin + height * cos) / 2;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  return { minX: cx - halfW, minY: cy - halfH, maxX: cx + halfW, maxY: cy + halfH };
}

export function unionBounds(list: readonly Bounds[]): Bounds {
  return {
    minX: Math.min(...list.map(b => b.minX)),
    minY: Math.min(...list.map(b => b.minY)),
    maxX: Math.max(...list.map(b => b.maxX)),
    maxY: Math.max(...list.map(b => b.maxY)),
  };
}

/**
 * 沿页面坐标轴镜像元素：以 `axis` 为对称轴（水平翻转为 x 坐标，垂直翻转为 y 坐标）。
 * 镜像会反转旋转方向，因此角度取反并切换对应的翻转标记。
 */
export function mirrorElement(el: DesignElement, direction: 'horizontal' | 'vertical', axis: number): Partial<DesignElement> {
  const rotation = normalizeAngle(-el.rotation);
  return direction === 'horizontal'
    ? { x: roundGeometry(2 * axis - el.x - el.width), rotation, flipX: !el.flipX }
    : { y: roundGeometry(2 * axis - el.y - el.height), rotation, flipY: !el.flipY };
}

/**
 * 改变宽高并保持左上角不动（计入旋转与缩放）。
 * 元素绕中心旋转，直接修改 width / height 会让旋转后的左上角偏移。
 */
export function resizeFromTopLeft(el: ElementGeometry, width: number, height: number): Pick<DesignElement, 'x' | 'y' | 'width' | 'height'> {
  const rad = (el.rotation * Math.PI) / 180;
  const dx = ((width - el.width) * Math.abs(el.scaleX)) / 2;
  const dy = ((height - el.height) * Math.abs(el.scaleY)) / 2;
  const cx = el.x + el.width / 2 + dx * Math.cos(rad) - dy * Math.sin(rad);
  const cy = el.y + el.height / 2 + dx * Math.sin(rad) + dy * Math.cos(rad);
  return { x: roundGeometry(cx - width / 2), y: roundGeometry(cy - height / 2), width: roundGeometry(width), height: roundGeometry(height) };
}

/** 解组时把组的位移、缩放、旋转、翻转与透明度折算到子元素，保持画面不变 */
export function detachFromGroup(group: GroupElement, child: DesignElement): DesignElement {
  const flipX = group.flipX ? -1 : 1;
  const flipY = group.flipY ? -1 : 1;
  const localX = (child.x + child.width / 2 - group.width / 2) * group.scaleX * flipX;
  const localY = (child.y + child.height / 2 - group.height / 2) * group.scaleY * flipY;
  const rad = (group.rotation * Math.PI) / 180;
  const cx = group.x + group.width / 2 + localX * Math.cos(rad) - localY * Math.sin(rad);
  const cy = group.y + group.height / 2 + localX * Math.sin(rad) + localY * Math.cos(rad);
  const mirrored = flipX * flipY < 0;
  const scaleX = child.scaleX * group.scaleX;
  const scaleY = child.scaleY * group.scaleY;
  // 文字的缩放折算进字号，与直接拖动缩放的结果一致
  const size = child.type === 'text' ? foldTextScale(child, scaleX, scaleY) : { width: child.width, height: child.height, scaleX, scaleY };
  return {
    ...child,
    ...size,
    x: roundGeometry(cx - size.width / 2),
    y: roundGeometry(cy - size.height / 2),
    rotation: normalizeAngle(group.rotation + (mirrored ? -child.rotation : child.rotation)),
    opacity: child.opacity * group.opacity,
    ...(group.flipX ? { flipX: !child.flipX } : {}),
    ...(group.flipY ? { flipY: !child.flipY } : {}),
  } as DesignElement;
}
