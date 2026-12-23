import Base from './Base';
import { HandlersOptions, PROPERTIES_TO_INCLUDE } from '../common';
import {
  ActiveSelection,
  Textbox,
  FabricObject,
  InteractiveFabricObject,
  controlsUtils,
  type Control,
  type TPointerEvent,
  type TPointerEventInfo,
  type Transform,
  type TransformActionHandler,
} from 'fabric';

FabricObject.customProperties = PROPERTIES_TO_INCLUDE;

/** Shift 旋转时的固定步进（度），走 Fabric 内置 snapAngle */
const SHIFT_ROTATE_SNAP = 10;

/** 旋转柄尺寸（稿定风格圆形按钮） */
const MTR_CONTROL_SIZE = 22;
/** 相对顶边的偏移：与顶边/中点控制留出间距，无连接竖线 */
const MTR_OFFSET_Y = -34;

/** 将 Fabric 0–360 角转为 -180–180，便于展示 */
export function toSignedAngle(angle: number): number {
  let a = ((angle % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return Math.round(a);
}

/**
 * 包装 Fabric 官方 rotationWithSnapping：
 * - 仍走 wrapWithFixedAnchor，旋转时锚点不漂
 * - 仅在按住 Shift 时临时打开 snapAngle=10
 */
const rotationWithShiftSnap: TransformActionHandler = (eventData: TPointerEvent, transform: Transform, x: number, y: number) => {
  const target = transform.target;
  const prevSnapAngle = target.snapAngle;
  const prevSnapThreshold = target.snapThreshold;

  if (eventData.shiftKey) {
    target.snapAngle = SHIFT_ROTATE_SNAP;
    // 阈值 = 步进：整圈都被吸附覆盖，效果为每格固定 10°
    target.snapThreshold = SHIFT_ROTATE_SNAP;
  } else {
    target.snapAngle = 0;
  }

  try {
    return controlsUtils.rotationWithSnapping(eventData, transform, x, y);
  } finally {
    target.snapAngle = prevSnapAngle;
    target.snapThreshold = prevSnapThreshold;
  }
};

/**
 * 旋转图标：白底圆钮 + Lucide refresh-ccw path
 * @see https://lucide.dev/icons/refresh-ccw
 */
const ROTATE_ICON_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none">
  <circle cx="12" cy="12" r="11.25" fill="#FFFFFF" stroke="rgba(0,0,0,0.12)" stroke-width="0.75"/>
  <g transform="translate(12 12) scale(0.6) translate(-12 -12)" stroke="#1A1A1A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
    <path d="M3 3v5h5"/>
    <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
    <path d="M16 16h5v5"/>
  </g>
</svg>`.trim();

/**
 * hover 光标：Lucide rotate-ccw（黑 + 白描边，略小于 24 便于辨认）
 * @see https://lucide.dev/icons/rotate-ccw
 */
const ROTATE_CURSOR_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none">
  <g stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
    <path d="M3 3v5h5"/>
  </g>
  <g stroke="#111111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
    <path d="M3 3v5h5"/>
  </g>
</svg>`.trim();

const ROTATE_CURSOR = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(ROTATE_CURSOR_SVG)}") 7 7, crosshair`;

let rotateIconImage: HTMLImageElement | null = null;
let rotateIconReady = false;
let rotateIconLoading = false;
const rotateIconReadyCallbacks: Array<() => void> = [];

function ensureRotateIcon(onReady?: () => void): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  if (rotateIconReady) return rotateIconImage;
  if (onReady) rotateIconReadyCallbacks.push(onReady);
  if (rotateIconImage || rotateIconLoading) return rotateIconImage;

  rotateIconLoading = true;
  const img = new Image();
  img.decoding = 'sync';
  img.onload = () => {
    rotateIconReady = true;
    rotateIconLoading = false;
    const cbs = rotateIconReadyCallbacks.splice(0);
    cbs.forEach((cb) => cb());
  };
  img.onerror = () => {
    rotateIconLoading = false;
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ROTATE_ICON_SVG)}`;
  rotateIconImage = img;
  return img;
}

/**
 * 稿定风格旋转控件：白底圆钮 + 双向弯曲箭头（上下文已是屏幕坐标，图标保持正向）
 */
function renderRotateControl(
  this: Control,
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  _styleOverride: unknown,
  fabricObject: FabricObject,
) {
  const size = this.sizeX || MTR_CONTROL_SIZE;
  const img = ensureRotateIcon(() => {
    fabricObject.canvas?.requestRenderAll();
  });

  if (img && rotateIconReady) {
    ctx.drawImage(img, left - size / 2, top - size / 2, size, size);
    return;
  }

  // SVG 未就绪时的轻量占位，避免闪一下空控件
  ctx.save();
  ctx.beginPath();
  ctx.arc(left, top, size / 2 - 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function patchMtrControl(controls: Record<string, Control>) {
  const mtr = controls.mtr;
  if (!mtr) return;

  mtr.actionHandler = rotationWithShiftSnap;
  mtr.withConnection = false;
  mtr.offsetY = MTR_OFFSET_Y;
  mtr.sizeX = MTR_CONTROL_SIZE;
  mtr.sizeY = MTR_CONTROL_SIZE;
  mtr.render = renderRotateControl;
  // hover / 拖转时显示旋转示意光标（rotationStyleHandler 会读 cursorStyle）
  mtr.cursorStyle = ROTATE_CURSOR;
}

/** 扩展默认 mtr：Shift → 10° 吸附 + 稿定风格图标。须在创建对象之前调用。 */
function patchRotationControls() {
  const origFabricCreate = FabricObject.createControls;
  FabricObject.createControls = () => {
    const result = origFabricCreate.call(FabricObject);
    patchMtrControl(result.controls);
    return result;
  };

  const origTextboxCreate = Textbox.createControls;
  Textbox.createControls = () => {
    const result = origTextboxCreate.call(Textbox);
    patchMtrControl(result.controls);
    return result;
  };
}

/** 统一控件与选框主题配置（供 CustomHandler 与图片裁剪等交互插件共享） */
export const DEFAULT_CONTROL_THEME = {
  selectionColor: 'rgba(55, 130, 247, 0.15)',
  selectionBorderColor: '#3782F7',
  selectionLineWidth: 1.5,
  borderColor: '#3782F7',
  cornerColor: '#ffffff',
  cornerStrokeColor: '#3782F7',
  cornerStyle: 'rect' as 'rect' | 'circle',
  cornerSize: 10,
  transparentCorners: false,
  borderScaleFactor: 2,
} as const;

class CustomHandler extends Base {
  private isRotating = false;
  private hovered: FabricObject | null = null;
  private static controlsPatched = false;

  constructor(props: HandlersOptions) {
    super(props);
    this.init();
  }

  init() {
    // 全局只 patch 一次（HMR / 多实例时避免层层包装）
    if (!CustomHandler.controlsPatched) {
      patchRotationControls();
      CustomHandler.controlsPatched = true;
    }

    // 设置画布的选择框样式（框选时的矩形框）
    this.canvas.selectionColor = DEFAULT_CONTROL_THEME.selectionColor;
    this.canvas.selectionBorderColor = DEFAULT_CONTROL_THEME.selectionBorderColor;
    this.canvas.selectionLineWidth = DEFAULT_CONTROL_THEME.selectionLineWidth;

    Textbox.ownDefaults = {
      ...Textbox.ownDefaults,
      _wordJoiners: /[\t\r]/, // 文字非空格不换行
      perPixelTargetFind: false, // 文字使用包围盒检测，不做像素穿透（更容易点击）
    };

    // ⚠️ 控制器主题必须设置在 InteractiveFabricObject.ownDefaults 上
    // 因为 fabric v6 构造函数中硬编码了:
    //   Object.assign(this, ..., InteractiveFabricObject.ownDefaults)
    // 如果只改 FabricObject.ownDefaults，会被 InteractiveFabricObject.ownDefaults 覆盖
    InteractiveFabricObject.ownDefaults = {
      ...InteractiveFabricObject.ownDefaults,
      // 边框样式
      borderColor: DEFAULT_CONTROL_THEME.borderColor, // 选中时边框颜色
      // 控制点样式
      cornerColor: DEFAULT_CONTROL_THEME.cornerColor, // 控制点填充颜色（白色）
      cornerStrokeColor: DEFAULT_CONTROL_THEME.cornerStrokeColor, // 控制点边框颜色
      cornerStyle: DEFAULT_CONTROL_THEME.cornerStyle, // 控制点形状: 'rect' | 'circle'
      cornerSize: DEFAULT_CONTROL_THEME.cornerSize,
      transparentCorners: DEFAULT_CONTROL_THEME.transparentCorners, // 控制点不透明（显示填充色）
      objectCaching: false,
      borderScaleFactor: DEFAULT_CONTROL_THEME.borderScaleFactor,
      perPixelTargetFind: true, // 像素穿透检测（Textbox 单独关闭）
    };

    // 多选（ActiveSelection）时也应用同样的主题风格，使用虚线边框区分于单选
    ActiveSelection.ownDefaults = {
      ...ActiveSelection.ownDefaults,
      // 边框样式
      borderColor: DEFAULT_CONTROL_THEME.borderColor, // 边框颜色
      borderDashArray: [5, 5], // 虚线样式 [线段长度, 间隔长度]
      // 控制点样式
      cornerColor: DEFAULT_CONTROL_THEME.cornerColor, // 控制点填充颜色（白色）
      cornerStrokeColor: DEFAULT_CONTROL_THEME.cornerStrokeColor, // 控制点边框颜色
      cornerStyle: DEFAULT_CONTROL_THEME.cornerStyle, // 控制点形状: 'rect' | 'circle'
      transparentCorners: DEFAULT_CONTROL_THEME.transparentCorners, // 控制点不透明（显示填充色）
    };

    this.bindRotationEvents();
    this.bindHoverEvents();
  }

  destroy() {
    const canvas = this.canvas;
    canvas.off('object:rotating', this.onObjectRotating);
    canvas.off('mouse:up', this.onRotateEnd);
    canvas.off('after:render', this.drawRotateAngleLabel);
    canvas.off('mouse:over', this.onHoverOver);
    canvas.off('mouse:out', this.onHoverOut);
    canvas.off('after:render', this.drawHoverOutline);
    this.hovered = null;
  }

  private bindRotationEvents() {
    const canvas = this.canvas;
    canvas.on('object:rotating', this.onObjectRotating);
    canvas.on('mouse:up', this.onRotateEnd);
    canvas.on('after:render', this.drawRotateAngleLabel);
  }

  private bindHoverEvents() {
    const canvas = this.canvas;
    canvas.on('mouse:over', this.onHoverOver);
    canvas.on('mouse:out', this.onHoverOut);
    canvas.on('after:render', this.drawHoverOutline);
  }

  /** 画板、参考线和背景层没有可操作外框；已选中的对象由选框本身高亮 */
  private canHighlight(target: FabricObject | null | undefined): target is FabricObject {
    if (!target || !target.visible || target.evented === false) return false;
    const id = (target as FabricObject & { id?: string; isGuideline?: boolean }).id;
    if (id === 'workarea' || id?.startsWith('__ydesign_') || (target as FabricObject & { isGuideline?: boolean }).isGuideline) {
      return false;
    }
    const active = this.canvas.getActiveObject();
    if (!active) return true;
    if (active === target) return false;
    return !(active instanceof ActiveSelection && active.getObjects().includes(target));
  }

  private setHovered(target: FabricObject | null) {
    if (this.hovered === target) return;
    this.hovered = target;
    this.canvas.requestRenderAll();
  }

  private onHoverOver = (event: TPointerEventInfo) => {
    if (this.canvas.skipTargetFind || (this.canvas as { _currentTransform?: unknown })._currentTransform) {
      this.setHovered(null);
      return;
    }
    this.setHovered(this.canHighlight(event.target) ? event.target : null);
  };

  private onHoverOut = (event: TPointerEventInfo) => {
    if (event.target && this.hovered && event.target !== this.hovered) return;
    this.setHovered(null);
  };

  /** 只画外框，不画控制点；直线默认不画选框，hover 时仍给出外框 */
  private drawHoverOutline = () => {
    const target = this.hovered;
    if (!target || !this.canHighlight(target) || this.canvas.skipTargetFind) return;
    if ((this.canvas as { _currentTransform?: unknown })._currentTransform) return;
    if (!this.canvas.getObjects().includes(target) && !target.group) {
      this.hovered = null;
      return;
    }
    const ctx = this.canvas.contextTop;
    if (!ctx) return;
    target.setCoords();
    target._renderControls(ctx, { hasControls: false, hasBorders: true });
    this.canvas.contextTopDirty = true;
  };

  /** 仅标记旋转中；吸附已在 mtr.actionHandler 内完成，切勿在这里改 angle */
  private onObjectRotating = () => {
    this.isRotating = true;
  };

  private onRotateEnd = () => {
    if (!this.isRotating) return;
    this.isRotating = false;
    this.canvas.requestRenderAll();
    // 通知业务层同步工具栏角度（store.setupEditorListeners → _triggerUpdate）
    this.editor.emit('object:modified', {
      target: this.canvas.getActiveObject(),
      action: 'rotate',
    });
  };

  /**
   * 旋转拖拽时在 mtr 控制点旁绘制度数（用 oCoords.mtr，跟随旋转柄，而非 AABB 顶边）
   */
  private drawRotateAngleLabel = () => {
    if (!this.isRotating) return;

    const target = this.canvas.getActiveObject();
    if (!target) return;

    const ctx = this.canvas.contextTop;
    if (!ctx) return;

    // setCoords 保证 oCoords 与当前 angle 同步
    target.setCoords();
    const mtr = target.oCoords?.mtr;
    if (!mtr) return;

    const text = `${toSignedAngle(target.angle ?? 0)}°`;
    // 标签放在旋转柄正下方，贴近稿定交互
    const x = mtr.x;
    const height = 22;
    const y = mtr.y + MTR_CONTROL_SIZE / 2 + 4 + height / 2;

    ctx.save();
    ctx.font = '600 12px ui-sans-serif, system-ui, -apple-system, sans-serif';
    const textWidth = ctx.measureText(text).width;
    const padX = 8;
    const width = textWidth + padX * 2;
    const left = x - width / 2;
    const top = y - height / 2;
    const radius = 4;

    ctx.beginPath();
    ctx.moveTo(left + radius, top);
    ctx.lineTo(left + width - radius, top);
    ctx.quadraticCurveTo(left + width, top, left + width, top + radius);
    ctx.lineTo(left + width, top + height - radius);
    ctx.quadraticCurveTo(left + width, top + height, left + width - radius, top + height);
    ctx.lineTo(left + radius, top + height);
    ctx.quadraticCurveTo(left, top + height, left, top + height - radius);
    ctx.lineTo(left, top + radius);
    ctx.quadraticCurveTo(left, top, left + radius, top);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, top + height / 2);
    ctx.restore();
    // 交给 Fabric 在下一次渲染前清空顶层画布
    this.canvas.contextTopDirty = true;
  };
}

export default CustomHandler;
