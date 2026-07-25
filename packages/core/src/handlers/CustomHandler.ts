import Base from './Base';
import { HandlersOptions, PROPERTIES_TO_INCLUDE } from '../common';
import {
  ActiveSelection,
  Textbox,
  FabricObject,
  InteractiveFabricObject,
  controlsUtils,
  type TPointerEvent,
  type Transform,
  type TransformActionHandler,
} from 'fabric';

FabricObject.customProperties = PROPERTIES_TO_INCLUDE;

/** Shift 旋转时的固定步进（度），走 Fabric 内置 snapAngle */
const SHIFT_ROTATE_SNAP = 10;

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

function patchMtrControl(controls: Record<string, { actionHandler?: TransformActionHandler }>) {
  const mtr = controls.mtr;
  if (mtr) {
    mtr.actionHandler = rotationWithShiftSnap;
  }
}

/** 扩展默认 mtr：Shift → 10° 吸附。须在创建对象之前调用。 */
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

class CustomHandler extends Base {
  private isRotating = false;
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
    this.canvas.selectionColor = 'rgba(55, 130, 247, 0.15)';
    this.canvas.selectionBorderColor = '#3782F7';
    this.canvas.selectionLineWidth = 1.5;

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
      borderColor: '#3782F7', // 选中时边框颜色
      // 控制点样式
      cornerColor: '#ffffff', // 控制点填充颜色（白色）
      cornerStrokeColor: '#3782F7', // 控制点边框颜色
      cornerStyle: 'rect', // 控制点形状: 'rect' | 'circle'
      cornerSize: 10,
      transparentCorners: false, // 控制点不透明（显示填充色）
      objectCaching: false,
      borderScaleFactor: 2,
      perPixelTargetFind: true, // 像素穿透检测（Textbox 单独关闭）
    };

    // 多选（ActiveSelection）时也应用同样的主题风格，使用虚线边框区分于单选
    ActiveSelection.ownDefaults = {
      ...ActiveSelection.ownDefaults,
      // 边框样式
      borderColor: '#3782F7', // 边框颜色
      borderDashArray: [5, 5], // 虚线样式 [线段长度, 间隔长度]
      // 控制点样式
      cornerColor: '#ffffff', // 控制点填充颜色（白色）
      cornerStrokeColor: '#3782F7', // 控制点边框颜色
      cornerStyle: 'rect', // 控制点形状: 'rect' | 'circle'
      transparentCorners: false, // 控制点不透明（显示填充色）
    };

    this.bindRotationEvents();
  }

  private bindRotationEvents() {
    const canvas = this.canvas;
    canvas.on('object:rotating', this.onObjectRotating);
    canvas.on('mouse:up', this.onRotateEnd);
    canvas.on('after:render', this.drawRotateAngleLabel);
  }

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
    // 标签放在旋转柄右侧，贴近稿定交互
    const x = mtr.x + 28;
    const y = mtr.y;

    ctx.save();
    ctx.font = '600 12px ui-sans-serif, system-ui, -apple-system, sans-serif';
    const textWidth = ctx.measureText(text).width;
    const padX = 8;
    const height = 22;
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
  };
}

export default CustomHandler;
