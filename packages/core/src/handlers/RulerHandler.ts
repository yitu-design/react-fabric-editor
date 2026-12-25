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
import { HandlersOptions } from '../common';
import { Line, Point, Color } from 'fabric';
import type { TPointerEventInfo } from 'fabric';

// ---------- 配置 ----------
export interface GuideSnapshot {
  id: string;
  axis: 'x' | 'y';
  position: number;
}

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
  /** 画布上参考线增删或移动后的回调 */
  onGuidelinesChange?: (guides: GuideSnapshot[]) => void;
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
  guideId: string;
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

/**
 * 画一个两端渐变淡出的遮罩条，用于盖掉高亮区段两侧的背景刻度数字。
 * 两端 alpha=0 → 中间实色 → 两端 alpha=0，形成柔和过渡。
 */
function drawMask(
  ctx: CanvasRenderingContext2D,
  opt: { isHorizontal: boolean; left: number; top: number; width: number; height: number; color: string }
) {
  const { isHorizontal, left, top, width, height, color } = opt;
  if (width <= 0 || height <= 0) return;
  // 和 color 同色但 alpha=0，作为渐变两端
  const transparent = (() => {
    const c = new Color(color);
    c.setAlpha(0);
    return c.toRgba();
  })();
  const grad = isHorizontal ? ctx.createLinearGradient(left, 0, left + width, 0) : ctx.createLinearGradient(0, top, 0, top + height);
  grad.addColorStop(0, transparent);
  grad.addColorStop(0.33, color);
  grad.addColorStop(0.67, color);
  grad.addColorStop(1, transparent);
  ctx.save();
  ctx.fillStyle = grad;
  ctx.fillRect(left, top, width, height);
  ctx.restore();
}

/**
 * 拖动参考线进入标尺区域时使用的"删除"光标
 * —— 浏览器原生的"禁止"圈，提示用户松手即删除参考线。
 */
const DELETE_CURSOR = 'not-allowed';

class RulerHandler extends Base {
  public readonly options: Required<Omit<RulerHandlerOptions, 'onGuidelinesChange'>>;
  private onGuidelinesChange?: (guides: GuideSnapshot[]) => void;
  private guideSeq = 0;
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
    const { onGuidelinesChange, ...rest } = rulerOptions ?? {};
    this.onGuidelinesChange = onGuidelinesChange;
    this.options = {
      ruleSize: 20,
      fontSize: 10,
      backgroundColor: '#ffffff',
      borderColor: '#dddddd',
      textColor: '#888888',
      highlightColor: '#007fff',
      guidelineColor: '#4bec13',
      ...rest,
    };
  }

  // ==================== 公共 API ====================

  public get isEnabled() {
    return this._enabled;
  }

  public enable() {
    if (this._enabled) return;
    this._enabled = true;

    this.ctx = (this.canvas as any).getContext ? (this.canvas as any).getContext() : (this.canvas as any).contextContainer;

    this.canvas.on('after:render', this.onAfterRender);
    this.canvas.on('mouse:down', this.onMouseDown);
    this.canvas.on('mouse:move', this.onMouseMove);
    this.canvas.on('mouse:up', this.onMouseUp);
    this.canvas.on('selection:cleared', this.onSelectionCleared);
    // 任何新对象加入画布时，确保参考线保持在最顶层（命中检测优先）
    this.canvas.on('object:added', this.onObjectAdded);

    this.showGuidelines();
    this.bringGuidelinesToFront();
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
    this.canvas.off('object:added', this.onObjectAdded);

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
    this.emitGuidelinesChange();
  }

  /** 返回当前画布上的参考线快照（不含正在拖出的临时线） */
  public getGuideSnapshots(): GuideSnapshot[] {
    return this.getGuidelines()
      .filter(g => g !== this.tempGuideline)
      .map(g => ({
        id: g.guideId,
        axis: g.axis === 'horizontal' ? 'y' : 'x',
        position: g.axis === 'horizontal' ? (g.top || 0) : (g.left || 0),
      }));
  }

  /** 按外部状态同步画布上的参考线，不触发 onGuidelinesChange */
  public syncGuidelines(guides: readonly GuideSnapshot[]) {
    const existing = new Map(this.getGuidelines().map(g => [g.guideId, g]));
    const nextIds = new Set(guides.map(g => g.id));
    let changed = false;

    for (const [id, line] of existing) {
      if (!nextIds.has(id) && line !== this.tempGuideline) {
        this.canvas.remove(line);
        changed = true;
      }
    }

    for (const guide of guides) {
      const axis: RulerAxis = guide.axis === 'y' ? 'horizontal' : 'vertical';
      const current = existing.get(guide.id);
      if (current) {
        if (axis === 'horizontal' && current.top !== guide.position) {
          current.set({ top: guide.position });
          current.setCoords();
          changed = true;
        } else if (axis === 'vertical' && current.left !== guide.position) {
          current.set({ left: guide.position });
          current.setCoords();
          changed = true;
        }
      } else {
        const line = this.createGuideline(axis, guide.position, guide.id);
        line.set({ visible: this._enabled });
        this.canvas.add(line);
        changed = true;
      }
    }

    if (changed) {
      if (this._enabled) this.bringGuidelinesToFront();
      this.canvas.requestRenderAll();
    }
  }

  private emitGuidelinesChange() {
    this.onGuidelinesChange?.(this.getGuideSnapshots());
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

  /**
   * 把所有参考线置于画布最顶层，保证命中检测时优先被捕获
   * （否则鼠标落在图片上会先命中图片，永远选不到下方的参考线）。
   */
  private bringGuidelinesToFront() {
    const guides = this.getGuidelines();
    for (const g of guides) {
      this.canvas.bringObjectToFront(g);
    }
  }

  /** 有新对象加入画布（可能是图片、文字等）时，立即把参考线拉回最顶层 */
  private onObjectAdded = (opt: any) => {
    const target = opt?.target;
    // 如果本次加入的就是参考线，不需要额外处理（它已经在最顶层）
    if ((target as any)?.isGuideline) return;
    this.bringGuidelinesToFront();
  };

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

  /**
   * 创建一条参考线对象（fabric.Line）
   *
   * 关键点：
   * - points 跨度足够大，让线"看起来无穷长"
   * - padding 扩大命中区
   * - 重写 containsPoint，绕过 fabric.Line 长跨度时的命中精度问题，
   *   只要鼠标距离线本身 ≤ HIT_TOLERANCE 屏幕像素就视为命中
   * - 由我们在 after:render 阶段手画，绕过 canvas.clipPath 的裁剪
   *   （所以这里 stroke 设成透明，线本身在 fabric 主渲染管线里不画）
   */
  private createGuideline(axis: RulerAxis, pos: number, guideId?: string): GuidelineLine {
    const isHorizontal = axis === 'horizontal';
    const HIT_TOLERANCE = 6; // 命中容差，单位：屏幕像素

    // 跨度大但不至于超精度：用 vpt 反算"画布上能看到的范围"，外加几倍冗余
    const zoom = this.canvas.getZoom() || 1;
    const span = (Math.max(this.canvas.width || 1000, this.canvas.height || 1000) / zoom) * 4;
    const points: [number, number, number, number] = isHorizontal ? [-span, pos, span, pos] : [pos, -span, pos, span];

    const line = new Line(points, {
      stroke: 'rgba(0,0,0,0)', // fabric 主渲染管线不画；可视渲染由 renderGuidelines 接管
      strokeWidth: 1,
      padding: HIT_TOLERANCE,
      selectable: true,
      hasControls: false,
      hasBorders: false,
      originX: 'center',
      originY: 'center',
      lockMovementX: isHorizontal,
      lockMovementY: !isHorizontal,
      hoverCursor: isHorizontal ? 'ns-resize' : 'ew-resize',
      moveCursor: isHorizontal ? 'ns-resize' : 'ew-resize',
      evented: true,
      objectCaching: false,
      excludeFromExport: true,
      perPixelTargetFind: false,
      isGuideline: true,
      guideId: guideId ?? `guide-${++this.guideSeq}`,
      axis,
    } as any) as unknown as GuidelineLine;

    // 重写 containsPoint：用"鼠标到参考线的垂直距离 ≤ HIT_TOLERANCE 屏幕像素"判定
    // fabric v6 在 _searchPossibleTargets 里会用 absolutePointer (屏幕坐标) 调 containsPoint
    const handler = this;
    (line as any).containsPoint = function (this: GuidelineLine, point: Point) {
      const z = handler.canvas.getZoom();
      const vpt = handler.canvas.viewportTransform;
      if (!vpt) return false;
      if (this.axis === 'horizontal') {
        const screenY = (this.top || 0) * z + vpt[5];
        return Math.abs(point.y - screenY) <= HIT_TOLERANCE;
      } else {
        const screenX = (this.left || 0) * z + vpt[4];
        return Math.abs(point.x - screenX) <= HIT_TOLERANCE;
      }
    };

    // 拖动中：当指针落入标尺区域时，切换为"删除光标"提示用户松手即删
    (line as any).on('moving', (opt: any) => {
      if (!this._enabled) return;
      const e = opt?.e as MouseEvent | undefined;
      if (!e) return;
      const pointer = this.canvas.getViewportPoint(e);
      const onRuler = this.isPointOnRuler(pointer);
      if (onRuler) {
        // 切到"删除"光标 + 把 line 自己的 moveCursor 也同步覆盖
        // （fabric 在拖动时会优先使用 target.moveCursor）
        if (this.canvas.defaultCursor !== DELETE_CURSOR) {
          if (this.lastCursor === undefined) this.lastCursor = this.canvas.defaultCursor as string;
          this.canvas.defaultCursor = DELETE_CURSOR;
        }
        line.set({ moveCursor: DELETE_CURSOR });
      } else {
        // 离开了标尺区域 → 恢复对应方向的 resize 光标
        const restoreCursor = isHorizontal ? 'ns-resize' : 'ew-resize';
        if (this.canvas.defaultCursor === DELETE_CURSOR) {
          this.canvas.defaultCursor = restoreCursor;
        }
        line.set({ moveCursor: restoreCursor });
      }
    });

    // 拖回标尺区 → 删除
    (line as any).on('mouseup', (opt: any) => {
      if (!this._enabled) return;
      const pointer = (opt?.pointer ?? opt?.e) ? this.canvas.getViewportPoint(opt.e) : null;
      if (pointer && this.isPointOnRuler(pointer)) {
        this.canvas.remove(line);
      }
      // 不论是否删除，都要把 cursor 还原到默认
      if (this.lastCursor !== undefined) {
        this.canvas.defaultCursor = this.lastCursor;
        this.lastCursor = undefined;
      }
      this.canvas.requestRenderAll();
      this.emitGuidelinesChange();
    });

    return line;
  }

  // ==================== 内部：事件处理 ====================

  private onAfterRender = (e: any) => {
    // 避免内部 ctx 为空 / 多次渲染
    if (!this._enabled || !this.ctx || !e?.ctx) return;
    // 先画参考线（不受 canvas.clipPath 限制，因为此时 ctx 已 restore）
    this.renderGuidelines();
    // 再画标尺（盖在最上层，确保数字、刻度永远可见）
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
    const created = this.tempGuideline;
    if (created) {
      // 若没移动（点一下就松开）也让它可见（在标尺边缘生成一条线）
      created.set({ visible: true });
      created.setCoords();
      this.tempGuideline = null;
    }
    if (this.lastSelection !== undefined) {
      this.canvas.selection = this.lastSelection;
      this.lastSelection = undefined;
    }
    this.canvas.requestRenderAll();
    if (created) this.emitGuidelinesChange();
  };

  // ==================== 内部：绘制 ====================

  /**
   * 计算所有 active object 在标尺上的高亮区段
   *
   * 单位：画布坐标系（scene），不乘 vpt。
   * 普通对象：用 getCoords() 取 4 个角（画布坐标系），求 AABB
   * 参考线：直接 obj.left / obj.top
   */
  private calcObjectRect() {
    const active = this.canvas.getActiveObjects();
    if (active.length === 0) {
      this.objectRect = null;
      return;
    }

    const rects: HighlightRect[] = [];
    for (const obj of active) {
      let rect: HighlightRect;
      if ((obj as any).isGuideline) {
        const axis = (obj as any).axis as RulerAxis;
        if (axis === 'horizontal') {
          const sceneY = obj.top || 0;
          rect = { left: 0, top: sceneY, width: 0, height: 0, skip: 'x' };
        } else {
          const sceneX = obj.left || 0;
          rect = { left: sceneX, top: 0, width: 0, height: 0, skip: 'y' };
        }
      } else {
        // 普通对象：v6 里 getCoords() 返回 4 个角的"画布坐标"（已应用 scale + rotate，
        // 但没有应用 viewportTransform）。用 AABB 包住它们。
        // 参考：https://github.com/fabricjs/fabric.js/blob/master/src/shapes/Object/Object.ts
        let coords: Point[] | undefined;
        try {
          coords = (obj as any).getCoords?.();
        } catch {
          coords = undefined;
        }
        if (coords && coords.length >= 4) {
          const xs = coords.map(p => p.x);
          const ys = coords.map(p => p.y);
          const left = Math.min(...xs);
          const right = Math.max(...xs);
          const top = Math.min(...ys);
          const bottom = Math.max(...ys);
          rect = { left, top, width: right - left, height: bottom - top };
        } else {
          // fallback：用 left/top + scaled w/h
          const left = obj.left || 0;
          const top = obj.top || 0;
          const w = typeof (obj as any).getScaledWidth === 'function' ? (obj as any).getScaledWidth() : obj.width || 0;
          const h = typeof (obj as any).getScaledHeight === 'function' ? (obj as any).getScaledHeight() : obj.height || 0;
          rect = { left, top, width: w, height: h };
        }
      }
      rects.push(rect);
    }
    this.objectRect = {
      x: mergeLines(rects, true),
      y: mergeLines(rects, false),
    };
  }

  /**
   * 手动绘制所有参考线（在 after:render 阶段，不受 canvas.clipPath 限制）
   * 因此参考线可以延伸到 workarea 之外的灰色区域。
   */
  private renderGuidelines() {
    if (!this.ctx) return;
    const guides = this.getGuidelines();
    if (guides.length === 0) return;

    const ctx = this.ctx;
    const zoom = this.canvas.getZoom();
    const vpt = this.canvas.viewportTransform;
    if (!vpt) return;

    const w = this.canvas.width || 0;
    const h = this.canvas.height || 0;
    const activeIds = new Set(this.canvas.getActiveObjects().map(o => o));

    ctx.save();

    for (const g of guides) {
      if (g.visible === false) continue;
      const isActive = activeIds.has(g);
      // 选中时用主色（蓝），未选中绿色；都是 1px
      ctx.strokeStyle = isActive ? this.options.highlightColor : this.options.guidelineColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (g.axis === 'horizontal') {
        // 画布 y 坐标 → 屏幕 y
        const screenY = (g.top || 0) * zoom + vpt[5] + 0.5;
        ctx.moveTo(0, screenY);
        ctx.lineTo(w, screenY);
      } else {
        const screenX = (g.left || 0) * zoom + vpt[4] + 0.5;
        ctx.moveTo(screenX, 0);
        ctx.lineTo(screenX, h);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderRuler() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const zoom = this.canvas.getZoom();
    const vpt = this.canvas.viewportTransform;
    if (!vpt) return;

    const w = this.canvas.width || 0;
    const h = this.canvas.height || 0;

    // 标尺坐标系 = 画布坐标系（scene coord），原点 (0,0) 就是 workarea 左上角
    // （WorkareaHandler.normalizeWorkarea() 已保证 workarea.left/top 永远归零）。
    //
    // 屏幕像素 x → 画布坐标：sceneX = (screenX - vpt[4]) / zoom
    // 标尺左边缘 (screenX = 0) 对应的画布坐标就是 -vpt[4] / zoom。
    // 减去 workarea 的偏移量，让"workarea 左上角"显示为 0。
    const wa = this.editor.workareaHandler?.workarea;
    const waLeft = wa?.left || 0;
    const waTop = wa?.top || 0;

    const startX = -vpt[4] / zoom - waLeft;
    const startY = -vpt[5] / zoom - waTop;

    this.drawAxis(ctx, { isHorizontal: true, length: w, startValue: startX, zoom });
    this.drawAxis(ctx, { isHorizontal: false, length: h, startValue: startY, zoom });

    // 左上角转角遮罩
    this.drawCorner(ctx);
  }

  private drawAxis(ctx: CanvasRenderingContext2D, opt: { isHorizontal: boolean; length: number; startValue: number; zoom: number }) {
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
      const vpt = this.canvas.viewportTransform!;
      const offset = isHorizontal ? vpt[4] : vpt[5];
      const axis = isHorizontal ? 'x' : 'y';
      const highlight = new Color(highlightColor);
      highlight.setAlpha(0.45);
      const highlightFill = highlight.toRgba();

      ctx.save();
      for (const rect of this.objectRect[axis]) {
        if (rect.skip === axis) continue;
        // 画布坐标
        const sceneStart = isHorizontal ? rect.left : rect.top;
        const sceneLen = isHorizontal ? rect.width : rect.height;
        // 屏幕坐标（用于绘制）
        const screenStart = sceneStart * zoom + offset;
        const screenLen = sceneLen * zoom;

        // 遮罩背景（两端渐变淡出），盖住原来的刻度数字
        drawMask(ctx, {
          isHorizontal,
          left: isHorizontal ? screenStart - 40 : 0,
          top: isHorizontal ? 0 : screenStart - 40,
          width: isHorizontal ? screenLen + 80 : ruleSize - 6,
          height: isHorizontal ? ruleSize - 6 : screenLen + 80,
          color: backgroundColor,
        });

        // 蓝色高亮条
        ctx.fillStyle = highlightFill;
        if (isHorizontal) {
          ctx.fillRect(screenStart, ruleSize - 6, screenLen, 6);
        } else {
          ctx.fillRect(ruleSize - 6, screenStart, 6, screenLen);
        }

        // 两端数字（直接显示画布坐标）
        const startText = Math.round(sceneStart).toString();
        const endText = Math.round(sceneStart + sceneLen).toString();
        const sameText = startText === endText;

        ctx.fillStyle = highlightColor;
        ctx.font = `${fontSize}px sans-serif`;
        ctx.textBaseline = 'top';

        if (isHorizontal) {
          ctx.textAlign = sameText ? 'center' : 'right';
          ctx.fillText(startText, sameText ? screenStart + screenLen / 2 : screenStart - 2, 4);
          if (!sameText) {
            ctx.textAlign = 'left';
            ctx.fillText(endText, screenStart + screenLen + 2, 4);
          }
        } else {
          ctx.save();
          if (sameText) {
            ctx.translate(4, screenStart + screenLen / 2);
            ctx.rotate(-Math.PI / 2);
            ctx.textAlign = 'center';
            ctx.fillText(startText, 0, 0);
          } else {
            ctx.translate(4, screenStart - 2);
            ctx.rotate(-Math.PI / 2);
            ctx.textAlign = 'right';
            ctx.fillText(startText, 0, 0);
            ctx.restore();
            ctx.save();
            ctx.translate(4, screenStart + screenLen + 2);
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
