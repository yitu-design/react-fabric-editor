import { Control, Point, util, type FabricObject, type TPointerEvent, type Transform } from 'fabric';

/** 参数控制点的动作名：渲染器据此跳过几何回写 */
export const PARAM_ACTION = 'ydesign:param';

export interface ParamControlOptions {
  /** 控制点位置，对象局部坐标（原点为对象中心） */
  position(obj: FabricObject): { x: number; y: number };
  visible(obj: FabricObject): boolean;
  /** 拖动时更新对象；`point` 与 `start` 为鼠标当前、按下时的局部坐标 */
  drag(obj: FabricObject, point: Point, start: Point): void;
}

const toLocal = (obj: FabricObject, x: number, y: number) =>
  new Point(x, y).transform(util.invertTransform(obj.calcTransformMatrix()));

/** 画布上的圆形参数控制点（圆角、星形内径等），与缩放控制点用形状和颜色区分 */
export function createParamControl({ position, visible, drag }: ParamControlOptions): Control {
  const control = new Control({
    actionName: PARAM_ACTION,
    cursorStyleHandler: () => 'pointer',
    positionHandler: (_dim, _matrix, obj) =>
      new Point(position(obj as FabricObject)).transform(util.multiplyTransformMatrices(obj.getViewportTransform(), obj.calcTransformMatrix())),
    actionHandler: (_event: TPointerEvent, transform: Transform, x: number, y: number) => {
      const { target } = transform;
      if (target.lockScalingX) return false;
      drag(target, toLocal(target, x, y), toLocal(target, transform.ex, transform.ey));
      target.set('dirty', true);
      return true;
    },
    render: (ctx, left, top, _style, obj) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(left, top, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = obj.borderColor;
      ctx.stroke();
      ctx.restore();
    },
  });
  control.getVisibility = obj => visible(obj as FabricObject);
  return control;
}
