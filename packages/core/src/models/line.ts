/**
 * 直线几何（纯函数）。直线保存为「长度 + 旋转」：`width` 为长度、`height` 恒为 0，中心与旋转约定同其他元素，
 * 因此对齐、分布、组合、翻转无需特殊处理；端点由此推算，只在编辑时使用。
 */
import { roundGeometry } from './geometry';
import { createLineElement, normalizeAngle, type LineElement, type LineMarker } from './schema';
import type { Point2D } from './shapes';

type LineGeometry = Pick<LineElement, 'x' | 'y' | 'width' | 'height' | 'rotation'>;

/** 直线两端在所属坐标系中的位置；水平翻转即交换起点与终点 */
export function getLineEndpoints(el: LineGeometry & Partial<Pick<LineElement, 'scaleX' | 'flipX'>>): { start: Point2D; end: Point2D } {
  const half = ((el.width * Math.abs(el.scaleX ?? 1)) / 2) * (el.flipX ? -1 : 1);
  const rad = (el.rotation * Math.PI) / 180;
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const dx = half * Math.cos(rad);
  const dy = half * Math.sin(rad);
  return { start: { x: cx - dx, y: cy - dy }, end: { x: cx + dx, y: cy + dy } };
}

/** 由两端点求直线几何；`flipX` 需与元素当前翻转状态一致，否则起点与终点会对调 */
export function getLineGeometry(start: Point2D, end: Point2D, flipX = false): LineGeometry {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const width = Math.max(1, Math.hypot(dx, dy));
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI + (flipX ? 180 : 0);
  return {
    x: roundGeometry((start.x + end.x - width) / 2),
    y: roundGeometry((start.y + end.y) / 2),
    width: roundGeometry(width),
    height: 0,
    rotation: normalizeAngle(roundGeometry(angle)),
  };
}

/** 以 `anchor` 为固定端，把 `point` 吸附到最近的 45° 方向 */
export function snapLinePoint(anchor: Point2D, point: Point2D): Point2D {
  const length = Math.hypot(point.x - anchor.x, point.y - anchor.y);
  const step = Math.PI / 4;
  const angle = Math.round(Math.atan2(point.y - anchor.y, point.x - anchor.x) / step) * step;
  return { x: anchor.x + length * Math.cos(angle), y: anchor.y + length * Math.sin(angle) };
}

export interface LineDrawing {
  /** 线身，适用虚线 */
  shaft: string;
  /** 开放箭头，只描边，不适用虚线 */
  heads: string;
  /** 实心端点，以描边颜色填充 */
  solids: string;
}

/** 直线的绘制路径，原点为直线中心、沿 x 轴方向；画布与 SVG 导出共用 */
export function getLineDrawing(length: number, strokeWidth: number, startMarker: LineMarker = 'none', endMarker: LineMarker = 'none'): LineDrawing {
  const half = length / 2;
  const count = Number(startMarker !== 'none') + Number(endMarker !== 'none');
  // 端点随线宽变大；线很短时缩小，避免两端重叠
  const size = Math.min(Math.max(8, strokeWidth * 3.5), length / Math.max(1, count));
  const n = (value: number) => Number(value.toFixed(3));
  let heads = '';
  let solids = '';

  /** dir 为端点朝向：起点 -1，终点 1；返回线身在该端的 x 坐标 */
  const marker = (type: LineMarker, dir: 1 | -1): number => {
    const tip = half * dir;
    if (type === 'triangle') {
      const base = tip - size * dir;
      solids += `M ${n(tip)} 0 L ${n(base)} ${n(size / 2)} L ${n(base)} ${n(-size / 2)} Z `;
      return base;
    }
    if (type === 'circle') {
      const r = size / 2;
      const inner = tip - size * dir;
      solids += `M ${n(tip)} 0 A ${n(r)} ${n(r)} 0 1 1 ${n(inner)} 0 A ${n(r)} ${n(r)} 0 1 1 ${n(tip)} 0 Z `;
      return inner;
    }
    if (type === 'arrow') {
      // 尖角外凸约等于线宽，向内收回后箭尖正好落在端点上
      const point = tip - Math.min(strokeWidth, size / 2) * dir;
      const back = point - size * 0.8 * dir;
      heads += `M ${n(back)} ${n(size / 2)} L ${n(point)} 0 L ${n(back)} ${n(-size / 2)} `;
      return point;
    }
    return tip;
  };

  const from = marker(startMarker, -1);
  const to = marker(endMarker, 1);
  return { shaft: `M ${n(from)} 0 L ${n(to)} 0 `, heads, solids };
}

export type LineProps = Pick<LineElement, 'id'> & Partial<LineElement> & { start?: Point2D; end?: Point2D };

/** 由两端点或元素字段创建直线 */
export function createLine({ start, end, ...props }: LineProps): LineElement {
  return createLineElement({ ...props, ...(start && end ? getLineGeometry(start, end, props.flipX) : {}) });
}
