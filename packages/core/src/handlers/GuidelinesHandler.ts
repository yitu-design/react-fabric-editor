/**
 * 智能参考线
 *
 * 两阶段触发：
 *  1) 距离 ≤ showThreshold  → 仅显示参考线（视觉提示，不修改位置）
 *  2) 距离 ≤ snapThreshold  → 吸附到目标位置（必须 < showThreshold）
 *
 * 每个轴向（X / Y）只吸附到"最近"的候选，避免多个候选互相覆盖造成抖动。
 */
import { Point } from 'fabric';

import Base, { type HandlersOptions } from './Base';

type XKey = 'left' | 'center' | 'right';
type YKey = 'top' | 'center' | 'bottom';

interface GuidelineConfig {
  /** 显示参考线的距离阈值（画布坐标，像素） */
  showThreshold: number;
  /** 吸附距离阈值，必须 < showThreshold */
  snapThreshold: number;
  /** 参考线两端外延 */
  lineOffset: number;
  /** 参考线宽度 */
  lineWidth: number;
  /** 参考线颜色 */
  lineColor: string;
}

interface VLine {
  x: number;
  y1: number;
  y2: number;
}

interface HLine {
  y: number;
  x1: number;
  x2: number;
}

interface SnapCandidateX {
  targetValue: number;
  activeAxis: XKey;
  distance: number;
}

interface SnapCandidateY {
  targetValue: number;
  activeAxis: YKey;
  distance: number;
}

const DEFAULT_CONFIG: GuidelineConfig = {
  showThreshold: 8,
  snapThreshold: 4,
  lineOffset: 0,
  lineWidth: 1.2,
  lineColor: '#e056fd',
};

const X_KEYS: XKey[] = ['center', 'left', 'right'];
const Y_KEYS: YKey[] = ['center', 'top', 'bottom'];

class GuidelinesHandler extends Base {
  private _enabled = true;
  private _config: GuidelineConfig = { ...DEFAULT_CONFIG };

  private verticalLines: VLine[] = [];
  private horizontalLines: HLine[] = [];

  constructor(props: HandlersOptions) {
    super(props);
    this.bindCanvasEvents();
  }

  disable() {
    this._enabled = false;
  }

  enable() {
    this._enabled = true;
  }

  /** 动态调整参考线参数（阈值 / 颜色等） */
  setConfig(partial: Partial<GuidelineConfig>) {
    this._config = { ...this._config, ...partial };
  }

  destroy() {
    this.canvas.off('object:moving', this.handleMoving);
    this.canvas.off('after:render', this.handleRender);
    this.canvas.off('mouse:up', this.handleMouseUp);
  }

  private bindCanvasEvents() {
    this.canvas.on('object:moving', this.handleMoving);
    this.canvas.on('after:render', this.handleRender);
    this.canvas.on('mouse:up', this.handleMouseUp);
  }

  private handleRender = () => {
    if (this._enabled) this.drawLines();
  };

  private handleMouseUp = () => {
    this.verticalLines.length = 0;
    this.horizontalLines.length = 0;
    // 顶层画布有残留时补一帧，由 Fabric 清空
    if (this.canvas.contextTopDirty) this.canvas.requestRenderAll();
  };

  private handleMoving = (e: { target?: any }) => {
    if (!this._enabled) return;
    const active = e.target;
    if (!active) return;

    this.verticalLines.length = 0;
    this.horizontalLines.length = 0;

    const { showThreshold, snapThreshold, lineOffset } = this._config;
    const canvasObjects = this.canvas.getObjects();

    const { x: ax, y: ay } = active.getCenterPoint();
    const aw = active.getScaledWidth();
    const ah = active.getScaledHeight();

    const aXs: Record<XKey, number> = {
      left: ax - aw / 2,
      center: ax,
      right: ax + aw / 2,
    };
    const aYs: Record<YKey, number> = {
      top: ay - ah / 2,
      center: ay,
      bottom: ay + ah / 2,
    };

    let bestX: SnapCandidateX | null = null;
    let bestY: SnapCandidateY | null = null;

    for (let i = canvasObjects.length; i--; ) {
      const obj = canvasObjects[i];
      if (obj === active) continue;

      const { x: ox, y: oy } = obj.getCenterPoint();
      const ow = obj.getScaledWidth();
      const oh = obj.getScaledHeight();
      const isWorkarea = (obj as any).id === 'workarea';

      const oXs: Record<XKey, number> = {
        left: ox - ow / 2,
        center: ox,
        right: ox + ow / 2,
      };
      const oYs: Record<YKey, number> = {
        top: oy - oh / 2,
        center: oy,
        bottom: oy + oh / 2,
      };

      // 垂直方向（同名对齐：center↔center / left↔left / right↔right）
      for (const key of X_KEYS) {
        const dist = Math.abs(Math.round(aXs[key]) - Math.round(oXs[key]));
        if (dist > showThreshold) continue;

        this.verticalLines.push(buildVLine(oXs[key], oy, oh, ay, ah, isWorkarea, lineOffset));

        if (dist <= snapThreshold && (!bestX || dist < bestX.distance)) {
          bestX = { targetValue: oXs[key], activeAxis: key, distance: dist };
        }
      }

      // 水平方向
      for (const key of Y_KEYS) {
        const dist = Math.abs(Math.round(aYs[key]) - Math.round(oYs[key]));
        if (dist > showThreshold) continue;

        this.horizontalLines.push(buildHLine(oYs[key], ox, ow, ax, aw, isWorkarea, lineOffset));

        if (dist <= snapThreshold && (!bestY || dist < bestY.distance)) {
          bestY = { targetValue: oYs[key], activeAxis: key, distance: dist };
        }
      }
    }

    if (!bestX && !bestY) return;

    let nx = ax;
    let ny = ay;
    if (bestX) {
      const offset = bestX.activeAxis === 'left' ? aw / 2 : bestX.activeAxis === 'right' ? -aw / 2 : 0;
      nx = bestX.targetValue + offset;
    }
    if (bestY) {
      const offset = bestY.activeAxis === 'top' ? ah / 2 : bestY.activeAxis === 'bottom' ? -ah / 2 : 0;
      ny = bestY.targetValue + offset;
    }
    active.setPositionByOrigin(new Point(nx, ny), 'center', 'center');
  };

  private drawLines() {
    if (this.verticalLines.length === 0 && this.horizontalLines.length === 0) return;
    for (const v of this.verticalLines) {
      this.drawLine(v.x + 0.5, Math.min(v.y1, v.y2), v.x + 0.5, Math.max(v.y1, v.y2));
    }
    for (const h of this.horizontalLines) {
      this.drawLine(Math.min(h.x1, h.x2), h.y + 0.5, Math.max(h.x1, h.x2), h.y + 0.5);
    }
    // 交给 Fabric 在下一次渲染前清空顶层画布
    this.canvas.contextTopDirty = true;
    this.verticalLines.length = 0;
    this.horizontalLines.length = 0;
  }

  private drawLine(x1: number, y1: number, x2: number, y2: number) {
    const canvas = this.canvas;
    const ctx = canvas.getSelectionContext();
    const vt = canvas.viewportTransform;
    const zoom = canvas.getZoom();
    const { lineWidth, lineColor } = this._config;
    ctx.save();
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = lineColor;
    ctx.beginPath();
    ctx.moveTo(x1 * zoom + vt[4], y1 * zoom + vt[5]);
    ctx.lineTo(x2 * zoom + vt[4], y2 * zoom + vt[5]);
    ctx.stroke();
    ctx.restore();
  }
}

function buildVLine(x: number, oy: number, oh: number, ay: number, ah: number, isWorkarea: boolean, offset: number): VLine {
  if (isWorkarea) return { x, y1: -5000, y2: 5000 };
  return {
    x,
    y1: oy < ay ? oy - oh / 2 - offset : oy + oh / 2 + offset,
    y2: ay > oy ? ay + ah / 2 + offset : ay - ah / 2 - offset,
  };
}

function buildHLine(y: number, ox: number, ow: number, ax: number, aw: number, isWorkarea: boolean, offset: number): HLine {
  if (isWorkarea) return { y, x1: -5000, x2: 5000 };
  return {
    y,
    x1: ox < ax ? ox - ow / 2 - offset : ox + ow / 2 + offset,
    x2: ax > ox ? ax + aw / 2 + offset : ax - aw / 2 - offset,
  };
}

export default GuidelinesHandler;
