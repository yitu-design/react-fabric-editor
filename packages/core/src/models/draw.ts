/** 拖拽绘制的几何规则（纯函数，与渲染引擎无关） */
import type { LineElement, RectElement, ShapeElement, ShapeGeometry } from './schema';
import type { Point2D } from './shapes';

/** 绘制工具；`style` 为新元素的初始样式 */
export type DrawTool =
  | { type: 'rect'; style?: Partial<RectElement> }
  | { type: 'shape'; geometry: ShapeGeometry; aspect?: number; style?: Partial<ShapeElement> }
  | { type: 'line'; style?: Partial<LineElement> };

export interface DrawBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DrawBoxOptions {
  /** 锁定的宽高比（宽 / 高）；缺省为自由比例 */
  aspect?: number;
  /** 以起点为中心向四周展开 */
  fromCenter?: boolean;
}

/** 由拖拽起点和当前位置求图形外框，向任意方向拖动均可 */
export function getDrawBox(start: Point2D, current: Point2D, { aspect, fromCenter = false }: DrawBoxOptions = {}): DrawBox {
  const dx = current.x - start.x;
  const dy = current.y - start.y;
  let width = Math.abs(dx);
  let height = Math.abs(dy);
  if (aspect && aspect > 0) {
    // 取较大的一边，使外框始终覆盖到鼠标位置
    if (width / aspect > height) height = width / aspect;
    else width = height * aspect;
  }
  if (fromCenter) return { x: start.x - width, y: start.y - height, width: width * 2, height: height * 2 };
  return { x: dx < 0 ? start.x - width : start.x, y: dy < 0 ? start.y - height : start.y, width, height };
}
