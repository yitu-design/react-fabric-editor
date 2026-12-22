import { Control, FabricObject, Point, classRegistry, controlsUtils, util, type Transform, type TPointerEvent } from 'fabric';
import { getLineDrawing, getLineEndpoints, getLineGeometry, snapLinePoint } from '../../models/line';
import type { LineMarker } from '../../models/schema';

const escapeAttribute = (value: string) => value.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

/** 直线在画布上的两端位置，单位为父坐标系 */
function endpointsOf(line: LineObject) {
  return getLineEndpoints({
    x: line.left - line.width / 2,
    y: line.top,
    width: line.width,
    height: 0,
    rotation: line.angle,
    scaleX: line.scaleX,
    flipX: line.flipX,
  });
}

/** 拖动一端时另一端保持不动；按住 Shift 吸附到 45° 方向 */
function createEndpointControl(end: 'start' | 'end'): Control {
  const move = (event: TPointerEvent, { target }: Transform, x: number, y: number) => {
    const line = target as LineObject;
    if (line.lockScalingX) return false;
    const points = endpointsOf(line);
    const fixed = end === 'start' ? points.end : points.start;
    const moved = event.shiftKey ? snapLinePoint(fixed, { x, y }) : { x, y };
    const next = end === 'start' ? getLineGeometry(moved, fixed, line.flipX) : getLineGeometry(fixed, moved, line.flipX);
    line.set({ left: next.x + next.width / 2, top: next.y, width: next.width, angle: next.rotation, scaleX: 1, scaleY: 1 });
    return true;
  };
  return new Control({
    actionName: 'resizing',
    cursorStyleHandler: () => 'crosshair',
    positionHandler: (_dim, _matrix, object) =>
      new Point(((end === 'start' ? -1 : 1) * object.width) / 2, 0).transform(
        util.multiplyTransformMatrices(object.getViewportTransform(), object.calcTransformMatrix())
      ),
    actionHandler: controlsUtils.wrapWithFireEvent('resizing', move),
  });
}

/**
 * 直线与箭头。Fabric 自带的 `Line` 已弃用且不支持端点样式，这里按官方推荐的方式扩展 `FabricObject`：
 * 只实现绘制与 SVG 输出，命中、变换、投影都沿用基类。
 */
export class LineObject extends FabricObject {
  static type = 'YDesignLine';

  declare startMarker: LineMarker;
  declare endMarker: LineMarker;

  constructor() {
    super({ fill: '', strokeUniform: true, strokeMiterLimit: 10 });
    this.startMarker = 'none';
    this.endMarker = 'none';
    // 端点图形会超出包围盒，使用缓存会被裁掉
    this.objectCaching = false;
    this.hasBorders = false;
    // 细线也要容易点中
    this.padding = 6;
    this.controls = { start: createEndpointControl('start'), end: createEndpointControl('end') };
  }

  private getDrawing() {
    const scale = this.getObjectScaling();
    return { scale, ...getLineDrawing(this.width * scale.x, this.strokeWidth, this.startMarker, this.endMarker) };
  }

  _render(ctx: CanvasRenderingContext2D): void {
    if (!this.stroke || !this.strokeWidth) return;
    const { scale, shaft, heads, solids } = this.getDrawing();
    ctx.save();
    ctx.scale(1 / scale.x, 1 / scale.y);
    ctx.strokeStyle = ctx.fillStyle = this.stroke as string;
    ctx.lineWidth = this.strokeWidth;
    ctx.lineCap = this.strokeLineCap;
    ctx.lineJoin = this.strokeLineJoin;
    ctx.miterLimit = this.strokeMiterLimit;
    const dash = this.strokeDashArray ?? [];
    if (dash.length === 0) {
      // 一次描边，半透明时线身与箭头的交叠处不会变深
      ctx.setLineDash([]);
      ctx.stroke(new Path2D(shaft + heads));
    } else {
      ctx.setLineDash(dash);
      ctx.stroke(new Path2D(shaft));
      ctx.setLineDash([]);
      if (heads) ctx.stroke(new Path2D(heads));
    }
    if (solids) ctx.fill(new Path2D(solids));
    ctx.restore();
  }

  _toSVG(): string[] {
    const { scale, shaft, heads, solids } = this.getDrawing();
    return [
      '<g ',
      'COMMON_PARTS',
      `transform="scale(${1 / scale.x} ${1 / scale.y})">\n`,
      `<path d="${shaft}" style="fill: none;" />\n`,
      heads ? `<path d="${heads}" style="fill: none; stroke-dasharray: none;" />\n` : '',
      solids ? `<path d="${solids}" style="stroke: none; fill: ${escapeAttribute(String(this.stroke))};" />\n` : '',
      '</g>\n',
    ];
  }
}

classRegistry.setClass(LineObject);
