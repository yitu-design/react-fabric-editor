/**
 * 标尺 / 参考线 Handler（Fabric v6 原生实现）
 *
 * 设计思路：
 * 1. 标尺本身不是 fabric 对象，而是"画在 canvas 绘制上下文上"的装饰物：
 *    订阅 `after:render` → 在 canvas 的 2D context 上用原生 API 画刻度、数字、高亮。
 * 2. 参考线是普通的 `fabric.Line` 对象，但带自定义属性 `isGuideline = true` 和
 *    `axis: 'horizontal' | 'vertical'`。不走 fabric.util.createClass（v6 已废弃）。
 * 3. 用户在标尺区域按下鼠标 → 拖出一条临时参考线 → 松开落地。
 * 4. 参考线拖回标尺区域 → 自动删除。
 *
 * 公共 API：
 * - enable() / disable() / toggle() / isEnabled
 * - showGuidelines() / hideGuidelines() / clearGuidelines()
 * - hasGuidelines()
 */
import Base from './Base';
import { HandlersOptions } from '../interface';
import { Line, Point, Color } from 'fabric';
import type { TPointerEventInfo } from 'fabric';

// ---------- 配置 ----------
export interface RulerHandlerOptions {
  /** 标尺宽高（px），默认 20 */
  ruleSize?: number;
  /** 刻度数字字号，默认 10 */
  fontSize?: number;
  /** 背景色 */
  backgroundColor?: string;
  /** 文字颜色 */
  textColor?: string;
  /** 边框色 */
  borderColor?: string;
  /** 高亮颜色（选中对象时标尺上的蓝色区段） */
  highlightColor?: string;
  /** 参考线颜色 */
  guidelineColor?: string;
}

type RulerAxis = 'horizontal' | 'vertical';

type HighlightRect = {
  left: number;
  top: number;
  width: number;
  height: number;
  skip?: 'x' | 'y';
};

// 给 Line 扩展的运行时属性
interface GuidelineLine extends Line {
  isGuideline?: boolean;
  axis?: RulerAxis;
}

// 缩放档位与对应的刻度间隔（画布坐标系单位）
const ZOOM_STEPS = [0.02, 0.03, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 18];
const GAP_STEPS = [5000, 2500, 1000, 500, 250, 100, 50, 25, 10, 5, 2];

function getGap(zoom: number) {
  let i = 0;
  while (i < ZOOM_STEPS.length && ZOOM_STEPS[i] < zoom) i++;
  return GAP_STEPS[i - 1] || 5000;
}

/** 把多个矩形沿主轴合并（重叠或相接的合并成一段） */
function mergeLines(rects: HighlightRect[], isHorizontal: boolean) {
  const axis = isHorizontal ? 'left' : 'top';
  const length = isHorizontal ? 'width' : 'height';
  if (rects.length === 0) return [];
  const sorted = [...rects].sort((a, b) => a[axis] - b[axis]);
  const result: HighlightRect[] = [];
  let current = { ...sorted[0] };
  for (const item of sorted) {
    if (current[axis] + current[length] >= item[axis]) {
      current[length] = Math.max(current[axis] + current[length], item[axis] + item[length]) - current[axis];
    } else {
      result.push(current);
      current = { ...item };
    }
  }
  result.push(current);
  return result;
}

class RulerHandler extends Base {
  public readonly options: Required<RulerHandlerOptions>;
  private _enabled = false;
  private ctx: CanvasRenderingContext2D | null = null;

  /** 当前选中对象在标尺上的高亮区段 */
  private objectRect: { x: HighlightRect[]; y: HighlightRect[] } | null = null;

  /** 正在拖拽生成的临时参考线 */
  private tempGuideline: GuidelineLine | null = null;

  /** 缓存 cursor / selection，离开标尺区域时还原 */
  private lastCursor: string | undefined;
  private lastSelection: boolean | undefined;
  private lastHover: 'horizontal' | 'vertical' | 'out' = 'out';

  constructor(props: HandlersOptions, rulerOptions?: RulerHandlerOptions) {
    super(props);
    this.options = {
      ruleSize: 20,
      fontSize: 10,
      backgroundColor: '#ffffff',
      borderColor: '#dddddd',
      textColor: '#888888',
      highlightColor: '#007fff',
      guidelineColor: '#4bec13',
      ...rulerOptions,
    };
  }

  // ==================== 公共 API ====================

  public get isEnabled() {
    return this._enabled;
  }

  public enable() {
    if (this._enabled) return;
    this._enabled = true;

    this.ctx = (this.canvas as any).getContext
      ? (this.canvas as any).getContext()
      : (this.canvas as any).contextContainer;

    this.canvas.on('after:render', this.onAfterRender);
    this.canvas.on('mouse:down', this.onMouseDown);
    this.canvas.on('mouse:move', this.onMouseMove);
    this.canvas.on('mouse:up', this.onMouseUp);
    this.canvas.on('selection:cleared', this.onSelectionCleared);

    this.showGuidelines();
    this.canvas.requestRenderAll();
  }

  public disable() {
    if (!this._enabled) return;
    this._enabled = false;

    this.canvas.off('after:render', this.onAfterRender);
    this.canvas.off('mouse:down', this.onMouseDown);
    this.canvas.off('mouse:move', this.onMouseMove);
    this.canvas.off('mouse:up', this.onMouseUp);
    this.canvas.off('selection:cleared', this.onSelectionCleared);

    // 还原 cursor / selection（免得退出时鼠标样式残留）
    if (this.lastCursor !== undefined) {
      this.canvas.defaultCursor = this.lastCursor;
      this.lastCursor = undefined;
    }
    this.lastHover = 'out';
    this.objectRect = null;

    this.hideGuidelines();
    this.canvas.requestRenderAll();
  }

  public toggle() {
    this._enabled ? this.disable() : this.enable();
  }

  /** 移除所有参考线 */
  public clearGuidelines() {
    const guides = this.getGuidelines();
    if (guides.length === 0) return;
    this.canvas.remove(...guides);
    this.canvas.requestRenderAll();
  }

  /** 显示所有参考线 */
  public showGuidelines() {
    this.getGuidelines().forEach(g => g.set('visible', true));
    this.canvas.requestRenderAll();
  }

  /** 隐藏所有参考线（但保留对象） */
  public hideGuidelines() {
    this.getGuidelines().forEach(g => g.set('visible', false));
    this.canvas.requestRenderAll();
  }

  public hasGuidelines() {
    return this.getGuidelines().length > 0;
  }

  // ==================== 内部：参考线工具 ====================

  private getGuidelines(): GuidelineLine[] {
    return this.canvas.getObjects().filter((o: any) => o.isGuideline === true) as GuidelineLine[];
  }

  /** 判断画布坐标（以 canvas 左上角为原点、未乘 viewport 的屏幕坐标）是否落在标尺区域 */
  public isPointOnRuler(point: Point): RulerAxis | false {
    const { ruleSize } = this.options;
    const w = this.canvas.width || 0;
    const h = this.canvas.height || 0;
    // 竖向标尺：左边 ruleSize 宽
    if (point.x >= 0 && point.x <= ruleSize && point.y >= 0 && point.y <= h) {
      return 'vertical';
    }
    // 横向标尺：顶部 ruleSize 高
    if (point.y >= 0 && point.y <= ruleSize && point.x >= 0 && point.x <= w) {
      return 'horizontal';
    }
    return false;
  }

  /** 创建一条参考线对象（画布坐标系坐标） */
  private createGuideline(axis: RulerAxis, pos: number): GuidelineLine {
    // horizontal 线 = 水平线（y 固定）；vertical 线 = 垂直线（x 固定）
    const isHorizontal = axis === 'horizontal';
    // 给一个很长的线段，实际显示由 canvas 裁剪
    const points: [number, number, number, number] = isHorizontal
      ? [-100000, pos, 100000, pos]
      : [pos, -100000, pos, 100000];

    const line = new Line(points, {
      stroke: this.options.guidelineColor,
      strokeWidth: 1,
      selectable: true,
      hasControls: false,
      hasBorders: false,
      padding: 4,
      // v6 里默认 origin 是 'center'，这里显式指定
      originX: 'center',
      originY: 'center',
      lockMovementX: isHorizontal, // 水平参考线 → 只允许 y 方向拖动
      lockMovementY: !isHorizontal,
      hoverCursor: isHorizontal ? 'ns-resize' : 'ew-resize',
      moveCursor: isHorizontal ? 'ns-resize' : 'ew-resize',
      excludeFromExport: true,
      // 标记位，用于识别 & 序列化
      isGuideline: true,
      axis,
    } as any);

    // 参考线拖回标尺区 → 自动删除
    (line as any).on('mouseup', (opt: any) => {
      if (!this._enabled) return;
      const pointer = opt?.pointer ?? opt?.e ? this.canvas.getViewportPoint(opt.e) : null;
      if (pointer && this.isPointOnRuler(pointer)) {
        this.canvas.remove(line);
        this.canvas.requestRenderAll();
      }
    });

    return line;
  }

  // ==================== 内部：事件处理 ====================

  private onAfterRender = (e: any) => {
    // 避免内部 ctx 为空 / 多次渲染
    if (!this._enabled || !this.ctx || !e?.ctx) return;
    // 在主 context 上画标尺（选择框也在主 context 上）
    this.calcObjectRect();
    this.renderRuler();
  };

  private onSelectionCleared = () => {
    this.objectRect = null;
  };

  private onMouseDown = (opt: TPointerEventInfo) => {
    if (!this._enabled || !opt.viewportPoint || !opt.scenePoint) return;
    const hovered = this.isPointOnRuler(opt.viewportPoint);
    if (!hovered) return;

    // 备份并关闭框选
    this.lastSelection = this.canvas.selection;
    this.canvas.selection = false;

    // 新建临时参考线（用画布坐标系的绝对位置）
    const pos = hovered === 'horizontal' ? opt.scenePoint.y : opt.scenePoint.x;
    this.tempGuideline = this.createGuideline(hovered, pos);
    this.tempGuideline.set({ visible: false }); // 鼠标移动时再显示
    this.canvas.add(this.tempGuideline);
    this.canvas.setActiveObject(this.tempGuideline);
    this.canvas.requestRenderAll();
  };

  private onMouseMove = (opt: TPointerEventInfo) => {
    if (!this._enabled) return;

    // 正在拖拽参考线 → 跟随鼠标
    if (this.tempGuideline && opt.scenePoint) {
      if (this.tempGuideline.axis === 'horizontal') {
        this.tempGuideline.set({ top: opt.scenePoint.y, visible: true });
      } else {
        this.tempGuideline.set({ left: opt.scenePoint.x, visible: true });
      }
      this.tempGuideline.setCoords();
      this.canvas.requestRenderAll();
    }

    // 鼠标 hover 样式切换
    if (!opt.viewportPoint) return;
    const hovered = this.isPointOnRuler(opt.viewportPoint);
    if (!hovered) {
      if (this.lastHover !== 'out') {
        if (this.lastCursor !== undefined) {
          this.canvas.defaultCursor = this.lastCursor;
          this.lastCursor = undefined;
        }
        this.lastHover = 'out';
      }
      return;
    }
    if (this.lastHover === 'out' || this.lastHover !== hovered) {
      if (this.lastCursor === undefined) this.lastCursor = this.canvas.defaultCursor as string;
      this.canvas.defaultCursor = hovered === 'horizontal' ? 'ns-resize' : 'ew-resize';
      this.lastHover = hovered;
    }
  };

  private onMouseUp = () => {
    if (!this._enabled) return;
    // 结束参考线拖拽
    if (this.tempGuideline) {
      // 若没移动（点一下就松开）也让它可见（在标尺边缘生成一条线）
      this.tempGuideline.set({ visible: true });
      this.tempGuideline.setCoords();
      this.tempGuideline = null;
    }
    if (this.lastSelection !== undefined) {
      this.canvas.selection = this.lastSelection;
      this.lastSelection = undefined;
    }
    this.canvas.requestRenderAll();
  };

  // ==================== 内部：绘制 ====================

  /** 计算所有 active object 在标尺上的高亮区段 */
  private calcObjectRect() {
    const active = this.canvas.getActiveObjects();
    if (active.length === 0) {
      this.objectRect = null;
      return;
    }
    const rects: HighlightRect[] = [];
    for (const obj of active) {
      // getBoundingRect 返回的是屏幕（viewport）坐标
      const br = obj.getBoundingRect();
      const rect: HighlightRect = {
        left: br.left,
        top: br.top,
        width: br.width,
        height: br.height,
      };
      // 参考线本身不参与它自己那个轴向上的高亮
      if ((obj as any).isGuideline) {
        rect.skip = (obj as any).axis === 'horizontal' ? 'x' : 'y';
      }
      rects.push(rect);
    }
    this.objectRect = {
      x: mergeLines(rects, true),
      y: mergeLines(rects, false),
    };
  }

  private renderRuler() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const zoom = this.canvas.getZoom();
    const vpt = this.canvas.viewportTransform;
    if (!vpt) return;

    const w = this.canvas.width || 0;
    const h = this.canvas.height || 0;

    // 起始点对齐到 workspace 左上角（看 this.canvas 的主体对象）
    const firstObj = this.canvas.getObjects().find(o => !(o as any).isGuideline);
    let startX = -(vpt[4] / vpt[0]);
    let startY = -(vpt[5] / vpt[3]);
    if (firstObj) {
      const rect = firstObj.getBoundingRect();
      // rect 已经是 viewport 坐标：转换成画布坐标系需要除以 zoom 再减去 vpt
      startX = -rect.left / zoom;
      startY = -rect.top / zoom;
    }

    this.drawAxis(ctx, { isHorizontal: true, length: w, startValue: startX, zoom });
    this.drawAxis(ctx, { isHorizontal: false, length: h, startValue: startY, zoom });

    // 左上角转角遮罩
    this.drawCorner(ctx);
  }

  private drawAxis(
    ctx: CanvasRenderingContext2D,
    opt: { isHorizontal: boolean; length: number; startValue: number; zoom: number }
  ) {
    const { isHorizontal, length, startValue, zoom } = opt;
    const { ruleSize, fontSize, backgroundColor, borderColor, textColor, highlightColor } = this.options;
    const gap = getGap(zoom);
    const unitLength = length / zoom;
    const startPixel = startValue > 0 ? Math.floor(startValue / gap) * gap : Math.ceil(startValue / gap) * gap;
    const startOffset = startPixel - startValue;

    // 背景条
    ctx.save();
    ctx.fillStyle = backgroundColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    if (isHorizontal) {
      ctx.fillRect(0, 0, length, ruleSize);
      ctx.beginPath();
      ctx.moveTo(0, ruleSize + 0.5);
      ctx.lineTo(length, ruleSize + 0.5);
      ctx.stroke();
    } else {
      ctx.fillRect(0, 0, ruleSize, length);
      ctx.beginPath();
      ctx.moveTo(ruleSize + 0.5, 0);
      ctx.lineTo(ruleSize + 0.5, length);
      ctx.stroke();
    }
    ctx.restore();

    // 刻度 + 数字
    ctx.save();
    ctx.fillStyle = textColor;
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 1;
    ctx.font = `${fontSize}px sans-serif`;
    ctx.textBaseline = 'top';

    for (let i = 0; i + startOffset <= Math.ceil(unitLength); i += gap) {
      const pos = Math.round((startOffset + i) * zoom);
      const text = `${startPixel + i}`;

      if (isHorizontal) {
        // 刻度线
        ctx.beginPath();
        ctx.moveTo(pos + 0.5, ruleSize - 6);
        ctx.lineTo(pos + 0.5, ruleSize);
        ctx.stroke();
        // 数字
        ctx.textAlign = 'left';
        ctx.fillText(text, pos + 2, 4);
      } else {
        ctx.beginPath();
        ctx.moveTo(ruleSize - 6, pos + 0.5);
        ctx.lineTo(ruleSize, pos + 0.5);
        ctx.stroke();
        // 竖向的数字旋转 -90°
        ctx.save();
        ctx.translate(4, pos + 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'right';
        ctx.fillText(text, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();

    // 选中对象高亮
    if (this.objectRect) {
      const axis = isHorizontal ? 'x' : 'y';
      const highlight = new Color(highlightColor);
      highlight.setAlpha(0.45);
      const highlightFill = highlight.toRgba();

      ctx.save();
      for (const rect of this.objectRect[axis]) {
        if (rect.skip === axis) continue;
        const rectStart = isHorizontal ? rect.left : rect.top;
        const rectLength = isHorizontal ? rect.width : rect.height;

        // 遮罩背景，盖住原来的数字
        ctx.fillStyle = backgroundColor;
        if (isHorizontal) {
          ctx.fillRect(rectStart - 40, 0, rectLength + 80, ruleSize - 6);
        } else {
          ctx.fillRect(0, rectStart - 40, ruleSize - 6, rectLength + 80);
        }

        // 蓝色高亮条
        ctx.fillStyle = highlightFill;
        if (isHorizontal) {
          ctx.fillRect(rectStart, ruleSize - 6, rectLength, 6);
        } else {
          ctx.fillRect(ruleSize - 6, rectStart, 6, rectLength);
        }

        // 两端数字
        const startText = Math.round(rectStart / zoom + (isHorizontal ? this.getStartValue().x : this.getStartValue().y)).toString();
        const endText = Math.round((rectStart + rectLength) / zoom + (isHorizontal ? this.getStartValue().x : this.getStartValue().y)).toString();
        const sameText = startText === endText;

        ctx.fillStyle = highlightColor;
        ctx.font = `${fontSize}px sans-serif`;
        ctx.textBaseline = 'top';

        if (isHorizontal) {
          ctx.textAlign = sameText ? 'center' : 'right';
          ctx.fillText(startText, sameText ? rectStart + rectLength / 2 : rectStart - 2, 4);
          if (!sameText) {
            ctx.textAlign = 'left';
            ctx.fillText(endText, rectStart + rectLength + 2, 4);
          }
        } else {
          ctx.save();
          if (sameText) {
            ctx.translate(4, rectStart + rectLength / 2);
            ctx.rotate(-Math.PI / 2);
            ctx.textAlign = 'center';
            ctx.fillText(startText, 0, 0);
          } else {
            ctx.translate(4, rectStart - 2);
            ctx.rotate(-Math.PI / 2);
            ctx.textAlign = 'right';
            ctx.fillText(startText, 0, 0);
            ctx.restore();
            ctx.save();
            ctx.translate(4, rectStart + rectLength + 2);
            ctx.rotate(-Math.PI / 2);
            ctx.textAlign = 'left';
            ctx.fillText(endText, 0, 0);
          }
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }

  /** 获取当前标尺的 startValue（画布左上角在画布坐标系中的值） */
  private getStartValue() {
    const zoom = this.canvas.getZoom();
    const vpt = this.canvas.viewportTransform;
    if (!vpt) return { x: 0, y: 0 };
    const firstObj = this.canvas.getObjects().find(o => !(o as any).isGuideline);
    if (firstObj) {
      const rect = firstObj.getBoundingRect();
      return { x: -rect.left / zoom, y: -rect.top / zoom };
    }
    return { x: -(vpt[4] / vpt[0]), y: -(vpt[5] / vpt[3]) };
  }

  /** 画左上角正方形，盖住两条标尺在该点的交叉刻度 */
  private drawCorner(ctx: CanvasRenderingContext2D) {
    const { ruleSize, backgroundColor, borderColor } = this.options;
    ctx.save();
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, ruleSize, ruleSize);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ruleSize + 0.5, 0);
    ctx.lineTo(ruleSize + 0.5, ruleSize + 0.5);
    ctx.lineTo(0, ruleSize + 0.5);
    ctx.stroke();
    ctx.restore();
  }
}

export default RulerHandler;
