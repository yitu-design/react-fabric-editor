/**
 * 消除笔 (Inpaint) 处理器
 *
 * 设计思路：
 * 1. Mask 用一张"离屏 canvas"存储（位图层），覆盖整张 fabric canvas 区域
 * 2. 用一个 fabric.Image 把这张离屏 canvas 贴到画布上显示（selectable/evented = false）
 * 3. 所有涂抹操作（brush/rect/lasso/eraser）都画到离屏 canvas 上
 *    - brush/eraser：用原生 pointermove 高频采样 + quadraticCurveTo 平滑贝塞尔
 *      连线（和 fabric PencilBrush 一致），确保快速画动不出现名珠串/断笔
 *    - rect：鼠标拖拽时在临时 overlay 上画虚线预览，抬起时 fillRect 到 mask
 *    - lasso：鼠标拖拽时记录路径，抬起时 closePath + fill 到 mask
 * 4. 撒销/重做：每一笔（pointerdown→pointerup）完成时，将 mask 离屏 canvas 的
 *    ImageData 快照压入 undo 栈；支持 undo/redo
 * 5. 进入/退出模式时锁定画布交互，图片不可选中不可控制
 * 6. 绘制时不在每个 move 中 requestRenderAll，而是用 RAF 节流，避免采样掉点
 */
import Base from './Base';
import { HandlersOptions } from '../common';
import { FabricObject, FabricImage, Rect, Point, Polyline } from 'fabric';

export type InpaintMode = 'brush' | 'rect' | 'lasso' | 'eraser';

// mask 显示颜色（蓝色半透明）
const MASK_COLOR = 'rgba(59, 130, 246, 0.5)';
const MASK_STROKE = 'rgba(255, 255, 255, 0.9)';

/**
 * 将 base64 dataURL 转换成 File 对象（用于 FormData 上传）
 */
function dataUrlToFile(dataUrl: string, filename: string): File {
  const arr = dataUrl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
}

/**
 * 将 dataURL 图片缩放到指定像素尺寸，输出 PNG Blob
 * 用于让 mask 的像素尺寸严格对齐原图（后端一般要求 image 和 mask 等尺寸）
 */
function resizeDataUrlToBlob(dataUrl: string, targetW: number, targetH: number): Promise<Blob | null> {
  return new Promise(resolve => {
    const imgEl = new Image();
    imgEl.onload = () => {
      const cvs = document.createElement('canvas');
      cvs.width = targetW;
      cvs.height = targetH;
      const ctx = cvs.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      // mask 是黑白图，最近邻缩放可以避免边缘灰度过渡（避免变成"灰色 mask"）
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(imgEl, 0, 0, targetW, targetH);
      cvs.toBlob(b => resolve(b), 'image/png');
    };
    imgEl.onerror = () => resolve(null);
    imgEl.src = dataUrl;
  });
}

class InpaintHandler extends Base {
  private isActive = false;
  private mode: InpaintMode = 'brush';
  private brushSize = 20;

  // mask 位图缓冲（离屏 canvas）
  private maskCanvas: HTMLCanvasElement | null = null;
  private maskCtx: CanvasRenderingContext2D | null = null;
  // mask 在 fabric 画布上的显示对象
  private maskImage: FabricImage | null = null;
  // 框选/圈选的临时预览对象（虚线框、虚线路径）
  private previewObject: FabricObject | null = null;

  // 绘制状态
  private isDrawing = false;
  private lastPoint: Point | null = null;
  private startPoint: Point | null = null;
  private lassoPath: Point[] = [];
  // 笔刷/橡皮擦专用：当前一笔的全部采样点（mask 局部坐标）
  private brushPoints: Point[] = [];
  // 起笔时的 mask 快照：每帧先恢复到这个基线再重绘整条路径，
  // 避免半透明色多次叠加变深。
  private strokeBaseImageData: ImageData | null = null;
  // pointer id（用于 setPointerCapture，鼠标拖出 canvas 也能继续画）
  private activePointerId: number | null = null;
  // RAF 节流：在一个帧内合并多次 move 采样的画布刷新
  private renderRafId: number | null = null;

  // 目标图片（在它上面涂抹）
  private targetImage: FabricImage | null = null;

  // 图片原始交互状态
  private imageOriginalState: {
    selectable: boolean;
    hasControls: boolean;
    evented: boolean;
    hoverCursor: string;
  } | null = null;

  // 被锁定的其他对象（进入模式时记录，退出时恢复）
  private lockedObjectsState: Array<{
    obj: FabricObject;
    selectable: boolean;
    evented: boolean;
  }> = [];

  // 笔画级撤销/重做栈（保存 mask 的 ImageData 快照）
  private undoStack: ImageData[] = [];
  private redoStack: ImageData[] = [];
  private maxHistorySize = 30;

  // 自定义圆形光标（DOM 覆盖层）
  private cursorEl: HTMLDivElement | null = null;
  private cursorVisible = false;

  // API 请求期间的 busy 遮罩
  private busyOverlayEl: HTMLDivElement | null = null;
  private isBusy = false;

  constructor(props: HandlersOptions) {
    super(props);
  }

  // ==================== 激活 / 退出 ====================

  /**
   * 激活消除笔模式
   */
  activate(image?: FabricImage) {
    if (this.isActive) return;

    // 找到目标图片
    this.targetImage = image || this.findTargetImage();
    if (!this.targetImage) {
      console.warn('[Inpaint] no target image found');
      return;
    }

    this.isActive = true;

    // 锁定目标图片交互
    this.imageOriginalState = {
      selectable: this.targetImage.selectable ?? true,
      hasControls: this.targetImage.hasControls ?? true,
      evented: this.targetImage.evented ?? true,
      hoverCursor: (this.targetImage as any).hoverCursor,
    };
    this.targetImage.set({
      selectable: false,
      hasControls: false,
      evented: false,
      hoverCursor: 'crosshair',
    });
    this.targetImage.setCoords();

    // 锁定其他所有对象的交互（但 workarea 保持原样）
    this.lockedObjectsState = [];
    this.canvas.getObjects().forEach(obj => {
      if (obj === this.targetImage) return;
      if ((obj as any).id === 'workarea') return;
      this.lockedObjectsState.push({
        obj,
        selectable: obj.selectable ?? true,
        evented: obj.evented ?? true,
      });
      obj.set({ selectable: false, evented: false });
    });

    this.canvas.discardActiveObject();
    // 禁用框选（防止拖拽时出现蓝色选择框）
    (this.canvas as any).selection = false;
    // brush/eraser 用自定义圆形光标，系统光标隐藏
    this.applyCursor();

    // 初始化 mask 离屏 canvas（覆盖目标图片区域）
    this.initMaskCanvas();

    // 初始化自定义圆形光标
    this.initBrushCursor();

    // 绑定事件
    this.bindEvents();

    // 初始快照（空 mask）
    this.pushSnapshot();

    // 监听全局历史变化：激活期间若发生 undo/redo（例如用户撤销掉本次消除替换），
    // 画布上的目标图片实例会被替换成反序列化出来的新实例，InpaintHandler 持有的
    // targetImage 引用会失效、锁定状态也会丢失（新对象 selectable 默认为 true），
    // 表现为"撤销后画布元素又被选中"。这里在历史变化后重新同步一次。
    this.editor.on?.('history:changed', this.onGlobalHistoryChanged);

    this.canvas.requestRenderAll();
    // 通知其他模块消除笔已激活（例如隐藏画布尺寸控制条）
    this.editor.emit('inpaint:activate');
  }

  /**
   * 退出消除笔模式
   */
  deactivate() {
    if (!this.isActive) return;
    this.isActive = false;

    this.unbindEvents();
    this.clearPreviewObject();
    this.destroyBrushCursor();
    this.editor.off?.('history:changed', this.onGlobalHistoryChanged);

    // 从画布移除 mask 显示对象
    if (this.maskImage) {
      this.canvas.remove(this.maskImage);
      this.maskImage = null;
    }
    this.maskCanvas = null;
    this.maskCtx = null;

    // 恢复图片状态
    if (this.targetImage && this.imageOriginalState) {
      this.targetImage.set({
        selectable: this.imageOriginalState.selectable,
        hasControls: this.imageOriginalState.hasControls,
        evented: this.imageOriginalState.evented,
        hoverCursor: this.imageOriginalState.hoverCursor,
      });
      this.targetImage.setCoords();
    }
    // 恢复其他对象交互
    this.lockedObjectsState.forEach(({ obj, selectable, evented }) => {
      obj.set({ selectable, evented });
    });
    this.lockedObjectsState = [];

    (this.canvas as any).selection = true;
    this.canvas.defaultCursor = 'default';
    this.canvas.hoverCursor = 'move';

    this.undoStack = [];
    this.redoStack = [];
    this.isDrawing = false;
    this.lastPoint = null;
    this.startPoint = null;
    this.lassoPath = [];

    this.canvas.requestRenderAll();
    this.emitStatus();
    // 通知其他模块消除笔已退出
    this.editor.emit('inpaint:deactivate');
  }

  // ==================== 外部 API ====================

  setMode(mode: InpaintMode) {
    this.mode = mode;
    this.clearPreviewObject();
    this.isDrawing = false;
    this.applyCursor();
    this.updateBrushCursorStyle();
  }

  setBrushSize(size: number) {
    this.brushSize = Math.max(1, Math.min(500, size));
    this.updateBrushCursorStyle();
  }

  getBrushSize() {
    return this.brushSize;
  }

  /**
   * 根据图片尺寸 + 画布缩放，推算一个在屏幕上视觉大小合适的默认画笔
   *
   * 思路：
   * - 最终在屏幕上显示的圆形直径 = brushSize(图片坐标) * 画布 zoom
   * - 我们希望这个直径约等于"图片在屏幕上可视短边"的 6%
   *   （人脸修瑕/消除的常见起始比例，经验值）
   * - 反推 brushSize = 图片短边 * 0.06（因为 图片短边*zoom 就是屏幕短边）
   *   → 所以 zoom 不需要显式参与
   * - 但如果图太大/太小，还要额外做钳制
   */
  computeDefaultBrushSize(): number {
    const img = this.targetImage;
    if (!img) return 20;

    // 图片在画布坐标系的可视尺寸（考虑图片自身 scale，但不含 canvas zoom）
    const w = (img.width || 0) * (img.scaleX || 1);
    const h = (img.height || 0) * (img.scaleY || 1);
    const minDim = Math.min(w, h);
    if (minDim <= 0) return 20;

    // 目标比例：画笔直径 ≈ 图片短边的 6%
    const ratio = 0.06;
    const raw = minDim * ratio;

    // 再做两次钳制：
    // 1) 图片坐标层面的上下限（防止 3127px 的图直接算出 180+，单击一下盖半张脸）
    // 2) 换算到屏幕像素后的上下限（保证视觉上可用）
    const zoom = this.canvas.getZoom?.() ?? 1;
    const screenSize = raw * zoom;

    // 期望屏幕直径在 24~80 之间
    const MIN_SCREEN = 24;
    const MAX_SCREEN = 80;
    let finalSize = raw;
    if (zoom > 0) {
      if (screenSize < MIN_SCREEN) {
        finalSize = MIN_SCREEN / zoom;
      } else if (screenSize > MAX_SCREEN) {
        finalSize = MAX_SCREEN / zoom;
      }
    }

    return Math.max(5, Math.round(finalSize));
  }

  /**
   * 根据图片尺寸 + 画布缩放，推算画笔大小的动态范围
   *
   * 思路（同 computeDefaultBrushSize 一致，以"屏幕视觉直径"为锚点反推）：
   * - min：屏幕上约 4px（能精细涂抹小毛发/缝隙）
   * - max：画笔直径能覆盖图片短边的 ~80%（单次可以盖大面积）
   * - step：取整后 max 的 1/40，保证 slider 拖拽顺滑
   *
   * 再做兜底钳制：
   * - min 下限 1，上限不超过 max/4
   * - max 下限 50，上限 2000（避免超大图导致上限不可控）
   */
  computeBrushSizeRange(): { min: number; max: number; step: number } {
    const img = this.targetImage;
    if (!img) return { min: 1, max: 200, step: 1 };

    const w = (img.width || 0) * (img.scaleX || 1);
    const h = (img.height || 0) * (img.scaleY || 1);
    const minDim = Math.min(w, h);
    if (minDim <= 0) return { min: 1, max: 200, step: 1 };

    const zoom = this.canvas.getZoom?.() ?? 1;

    // ===== max =====
    // 图片坐标系下：图片短边的 80%
    let max = Math.round(minDim * 0.8);
    // 钳制到合理区间
    max = Math.max(50, Math.min(2000, max));

    // ===== min =====
    // 屏幕上 4px 反推到图片坐标
    let min = zoom > 0 ? Math.round(4 / zoom) : 1;
    // 钳制：不小于 1，不大于 max/4
    min = Math.max(1, Math.min(Math.floor(max / 4), min));

    // ===== step =====
    // 大图时 step 也要放大，避免 slider 一格只动 1px 但 max=2000 很难拖
    const step = Math.max(1, Math.round(max / 40));

    return { min, max, step };
  }

  /**
   * 设置 busy 状态：请求 API 期间禁止画布交互，并显示全覆盖 loading 遮罩
   * @param busy  true=进入 loading，false=退出 loading
   * @param tip   遮罩上显示的提示文字（默认"AI 处理中..."）
   */
  setBusy(busy: boolean, tip = 'AI 处理中...') {
    if (this.isBusy === busy) return;
    this.isBusy = busy;

    if (busy) {
      // 1. 解绑画布事件，禁止涂抹
      this.unbindEvents();
      // 2. 隐藏圆形光标
      if (this.cursorEl) this.cursorEl.style.display = 'none';

      // 3. 创建全覆盖遮罩
      const host = this.getUpperCanvasEl();
      const container = host?.parentElement;
      if (container) {
        const overlay = document.createElement('div');
        overlay.style.cssText = [
          'position:absolute',
          'inset:0',
          'z-index:9999',
          'display:flex',
          'flex-direction:column',
          'align-items:center',
          'justify-content:center',
          'gap:10px',
          'background:rgba(0,0,0,0.35)',
          'cursor:not-allowed',
          'border-radius:inherit',
        ].join(';');

        // spinner SVG（纯 CSS 动画，不依赖 antd）
        overlay.innerHTML = `
          <style>
            @keyframes __inpaint_spin { to { transform: rotate(360deg); } }
          </style>
          <svg width="36" height="36" viewBox="0 0 36 36"
               style="animation:__inpaint_spin 0.8s linear infinite;flex-shrink:0">
            <circle cx="18" cy="18" r="14"
              fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="3"/>
            <path d="M18 4 A14 14 0 0 1 32 18"
              fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
          </svg>
          <span style="color:#fff;font-size:13px;font-weight:500;
                       text-shadow:0 1px 3px rgba(0,0,0,0.6);white-space:nowrap">
            ${tip}
          </span>
        `;
        container.appendChild(overlay);
        this.busyOverlayEl = overlay;
      }
    } else {
      // 1. 移除遮罩
      if (this.busyOverlayEl) {
        this.busyOverlayEl.parentElement?.removeChild(this.busyOverlayEl);
        this.busyOverlayEl = null;
      }
      // 2. 恢复圆形光标
      if (this.cursorEl && this.isBrushLikeMode()) {
        this.cursorEl.style.display = '';
      }
      // 3. 重新绑定画布事件
      this.bindEvents();
    }
  }

  /**
   * 清空所有 mask
   */
  clearAllMasks() {
    if (!this.maskCtx || !this.maskCanvas) return;
    this.maskCtx.clearRect(0, 0, this.maskCanvas.width, this.maskCanvas.height);
    this.refreshMaskDisplay();
    this.pushSnapshot();
    this.canvas.requestRenderAll();
  }

  /**
   * 用新的图片 URL 替换当前目标图片（一般用于后端消除处理完成后回填结果）
   * - 保持原图在画布上的 left/top/angle/scale 等位置信息不变
   * - 保持对象的图层顺序不变
   * - 重建 mask 离屏 canvas（新图尺寸可能与原图不同）
   * - 重置 undo/redo 栈（已消除的内容不应再被撤销）
   */
  async replaceTargetImageSrc(url: string): Promise<void> {
    if (!this.isActive || !this.targetImage) return;

    // 1. 加载新图（跨域图片需要 crossOrigin，否则后续 toDataURL 会污染）
    const newImg = await FabricImage.fromURL(url, { crossOrigin: 'anonymous' });
    if (!newImg) return;

    const oldImg = this.targetImage;

    // 2. 计算新图的 scale：保持"显示尺寸"与旧图一致
    const oldDisplayW = (oldImg.width || 0) * (oldImg.scaleX || 1);
    const oldDisplayH = (oldImg.height || 0) * (oldImg.scaleY || 1);
    const newNaturalW = newImg.width || oldDisplayW;
    const newNaturalH = newImg.height || oldDisplayH;
    const newScaleX = newNaturalW > 0 ? oldDisplayW / newNaturalW : 1;
    const newScaleY = newNaturalH > 0 ? oldDisplayH / newNaturalH : 1;

    // 3. 把新图的位置/变换对齐到旧图
    newImg.set({
      left: oldImg.left,
      top: oldImg.top,
      originX: oldImg.originX,
      originY: oldImg.originY,
      angle: oldImg.angle,
      flipX: oldImg.flipX,
      flipY: oldImg.flipY,
      skewX: oldImg.skewX,
      skewY: oldImg.skewY,
      scaleX: newScaleX,
      scaleY: newScaleY,
      selectable: false,
      hasControls: false,
      evented: false,
      hoverCursor: 'crosshair',
    });
    // 继承旧图的自定义 id（若有），这样外部引用/查找不会丢失
    const oldId = (oldImg as any).id;
    if (oldId !== undefined) (newImg as any).id = oldId;

    // 4. 在同一层级位置替换：先把新图插到旧图后面，再移除旧图
    const objects = this.canvas.getObjects();
    const oldIndex = objects.indexOf(oldImg);
    this.canvas.add(newImg);
    if (oldIndex >= 0) {
      this.canvas.moveObjectTo(newImg, oldIndex);
    }
    this.canvas.remove(oldImg);

    // 5. 更新内部引用
    this.targetImage = newImg;
    // 刷新"原始状态"（用于 deactivate 时恢复）——沿用旧图原有的 hoverCursor
    this.imageOriginalState = {
      selectable: true,
      hasControls: true,
      evented: true,
      hoverCursor: this.imageOriginalState?.hoverCursor ?? 'default',
    };

    // 6. 重建 mask（尺寸可能变化；无论如何都清空）
    if (this.maskImage) {
      this.canvas.remove(this.maskImage);
      this.maskImage = null;
    }
    this.maskCanvas = null;
    this.maskCtx = null;
    this.initMaskCanvas();

    // 7. 重置历史栈，并推入一个空快照作为新的起点
    this.undoStack = [];
    this.redoStack = [];
    this.pushSnapshot();

    this.canvas.requestRenderAll();

    // 8. 把"图片替换"作为一次修改写入编辑器的全局历史栈，
    //    这样用户退出消除笔后仍能通过顶部的 undo 按钮撤销本次消除
    this.editor.historyHandler?.save('modified');
  }

  /**
   * 撤销一笔
   */
  undo() {
    if (this.undoStack.length <= 1 || !this.maskCtx) return;
    const current = this.undoStack.pop()!;
    this.redoStack.push(current);
    const prev = this.undoStack[this.undoStack.length - 1];
    this.maskCtx.putImageData(prev, 0, 0);
    this.refreshMaskDisplay();
    this.canvas.requestRenderAll();
    this.emitStatus();
  }

  /**
   * 重做一笔
   */
  redo() {
    if (this.redoStack.length === 0 || !this.maskCtx) return;
    const next = this.redoStack.pop()!;
    this.undoStack.push(next);
    this.maskCtx.putImageData(next, 0, 0);
    this.refreshMaskDisplay();
    this.canvas.requestRenderAll();
    this.emitStatus();
  }

  /**
   * 获取当前撤销/重做是否可用
   */
  getHistoryStatus() {
    return {
      canUndo: this.undoStack.length > 1,
      canRedo: this.redoStack.length > 0,
    };
  }

  /**
   * 导出 mask（黑白）和原图
   */
  async exportMaskAndImage(): Promise<{ mask: string; image: string } | null> {
    const img = this.targetImage;
    if (!img || !this.maskCanvas) return null;

    const imgW = Math.round((img.width || 0) * (img.scaleX || 1));
    const imgH = Math.round((img.height || 0) * (img.scaleY || 1));

    // ===== 1. 导出 mask（黑白） =====
    // mask buffer 本身就是图片尺寸，直接读取
    const outMask = document.createElement('canvas');
    outMask.width = imgW;
    outMask.height = imgH;
    const outMaskCtx = outMask.getContext('2d')!;
    outMaskCtx.fillStyle = '#000000';
    outMaskCtx.fillRect(0, 0, imgW, imgH);

    const srcData = this.maskCtx!.getImageData(0, 0, imgW, imgH);
    const outData = outMaskCtx.getImageData(0, 0, imgW, imgH);
    for (let i = 0; i < srcData.data.length; i += 4) {
      if (srcData.data[i + 3] > 0) {
        outData.data[i] = 255;
        outData.data[i + 1] = 255;
        outData.data[i + 2] = 255;
        outData.data[i + 3] = 255;
      }
    }
    outMaskCtx.putImageData(outData, 0, 0);
    const maskDataUrl = outMask.toDataURL('image/png');

    // ===== 2. 导出原图（不含 mask 层） =====
    const maskVisible = this.maskImage?.visible;
    if (this.maskImage) this.maskImage.set('visible', false);
    this.canvas.renderAll();

    // getBoundingRect 返回的是"屏幕像素坐标"（已包含 viewportTransform + originX/Y + scale + angle）
    // 这正是 canvas.toDataURL 需要的 left/top/width/height 形式
    const rect = img.getBoundingRect();
    // 为了还原到图片的"真实像素分辨率"，用 multiplier 把当前 viewport 的缩放抵消掉
    // （img 实际像素 = img.width * scaleX，屏幕像素 = rect.width；二者的比值就是需要放大的倍数）
    const multiplier = rect.width > 0 ? imgW / rect.width : 1;

    const imageDataUrl = this.canvas.toDataURL({
      format: 'png',
      multiplier,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    });

    if (this.maskImage) {
      this.maskImage.set('visible', maskVisible ?? true);
      this.canvas.renderAll();
    }

    return { mask: maskDataUrl, image: imageDataUrl };
  }

  /**
   * 导出原图为 Blob
   *
   * 策略：
   * 1. 优先读 fabric.Image 的原始 src（getSrc），fetch 回来就是"原图本体"——
   *    不经过 canvas 重绘，分辨率/色彩/格式 100% 和原图一致；
   * 2. 若 src 是跨域且 CORS 受限导致 fetch 失败，回退到 HTMLImageElement + canvas.toDataURL
   *    （前提是图片加载时设置了 crossOrigin='anonymous'，fabric 默认支持）；
   * 3. 两者都失败才返回 null。
   */
  private async exportOriginalImageBlob(): Promise<{ blob: Blob; mime: string } | null> {
    const img = this.targetImage;
    if (!img) return null;

    // --- 方式 1：直接 fetch 原始 src ---
    try {
      const src = typeof (img as any).getSrc === 'function' ? (img as any).getSrc() : (img as any).src;
      if (src && typeof src === 'string') {
        // data:URL 直接转 blob
        if (src.startsWith('data:')) {
          const resp = await fetch(src);
          const blob = await resp.blob();
          return { blob, mime: blob.type || 'image/png' };
        }
        // http(s)/blob: URL，走网络
        const resp = await fetch(src, { mode: 'cors', credentials: 'omit' });
        if (resp.ok) {
          const blob = await resp.blob();
          return { blob, mime: blob.type || 'image/png' };
        }
      }
    } catch (e) {
      // 跨域 fetch 失败，走下面的回退方案
      console.warn('[inpaint] fetch original src failed, fallback to HTMLImageElement', e);
    }

    // --- 方式 2：从 HTMLImageElement 绘到离屏 canvas ---
    try {
      const el = (img as any).getElement?.() as HTMLImageElement | undefined;
      if (el && el.complete && el.naturalWidth > 0) {
        const cvs = document.createElement('canvas');
        cvs.width = el.naturalWidth;
        cvs.height = el.naturalHeight;
        const ctx = cvs.getContext('2d')!;
        ctx.drawImage(el, 0, 0);
        const blob: Blob | null = await new Promise(res => cvs.toBlob(res, 'image/png'));
        if (blob) return { blob, mime: 'image/png' };
      }
    } catch (e) {
      console.warn('[inpaint] draw HTMLImageElement to canvas failed', e);
    }

    return null;
  }

  /**
   * 导出 mask（黑白 PNG dataURL）
   * mask 离屏 canvas 本身就是图片像素坐标系，直接二值化后 toDataURL
   */
  private exportMaskDataUrl(): string | null {
    const img = this.targetImage;
    if (!img || !this.maskCanvas || !this.maskCtx) return null;

    const imgW = Math.round((img.width || 0) * (img.scaleX || 1));
    const imgH = Math.round((img.height || 0) * (img.scaleY || 1));

    const outMask = document.createElement('canvas');
    outMask.width = imgW;
    outMask.height = imgH;
    const outMaskCtx = outMask.getContext('2d')!;
    outMaskCtx.fillStyle = '#000000';
    outMaskCtx.fillRect(0, 0, imgW, imgH);

    const srcData = this.maskCtx.getImageData(0, 0, imgW, imgH);
    const outData = outMaskCtx.getImageData(0, 0, imgW, imgH);
    for (let i = 0; i < srcData.data.length; i += 4) {
      if (srcData.data[i + 3] > 0) {
        outData.data[i] = 255;
        outData.data[i + 1] = 255;
        outData.data[i + 2] = 255;
        outData.data[i + 3] = 255;
      }
    }
    outMaskCtx.putImageData(outData, 0, 0);
    return outMask.toDataURL('image/png');
  }

  /**
   * 导出 mask 与原图为 File 对象（适配后端 multipart/form-data 上传）
   * - imageFile: 原图（直接取自 fabric.Image 的原始 src，和原图 100% 一致）
   * - maskFile: mask 黑白图（PNG，白=涂抹区域，黑=保留）
   *
   * 注意：mask 的像素尺寸 = 原图的"显示像素尺寸"（img.width * scaleX），
   * 而原图文件的像素尺寸可能 = img.width（未缩放的自然尺寸）。
   * 如果后端要求 mask 与原图像素对齐，这里会把 mask 缩放到原图自然尺寸再输出。
   */
  async exportMaskAndImageAsFile(options?: { imageName?: string; maskName?: string }): Promise<{ imageFile: File; maskFile: File } | null> {
    const img = this.targetImage;
    if (!img) return null;

    // 1. 拿原图 blob（来自原始 src）
    const imageRes = await this.exportOriginalImageBlob();
    if (!imageRes) return null;

    // 2. 拿 mask dataURL
    const maskDataUrl = this.exportMaskDataUrl();
    if (!maskDataUrl) return null;

    // 3. 对齐 mask 与原图像素尺寸
    //    原图自然尺寸（解码后的真实像素）
    const el = (img as any).getElement?.() as HTMLImageElement | undefined;
    const naturalW = el?.naturalWidth || Math.round(img.width || 0);
    const naturalH = el?.naturalHeight || Math.round(img.height || 0);

    const alignedMaskBlob = await resizeDataUrlToBlob(maskDataUrl, naturalW, naturalH);
    if (!alignedMaskBlob) return null;

    // 4. 根据 mime 选文件后缀
    const imageExt = imageRes.mime.includes('jpeg') || imageRes.mime.includes('jpg') ? 'jpg' : imageRes.mime.includes('webp') ? 'webp' : 'png';
    const defaultImageName = options?.imageName || `image.${imageExt}`;
    const imageFile = new File([imageRes.blob], defaultImageName, { type: imageRes.mime });
    const maskFile = new File([alignedMaskBlob], options?.maskName || 'mask.png', { type: 'image/png' });

    return { imageFile, maskFile };
  }

  /**
   * 判断当前 mask 是否有任何涂抹（用于按钮 disable）
   */
  hasAnyMask(): boolean {
    if (!this.maskCtx || !this.maskCanvas) return false;
    const { width, height } = this.maskCanvas;
    if (width <= 0 || height <= 0) return false;
    // 采样若干像素以避免全量扫描（对大图有性能收益）
    // 但为了准确，先全量扫 alpha 通道；一般 mask 尺寸 <= 原图，还能接受。
    const data = this.maskCtx.getImageData(0, 0, width, height).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 0) return true;
    }
    return false;
  }

  // ==================== 初始化 mask 画布 ====================

  private initMaskCanvas() {
    const img = this.targetImage;
    if (!img) return;

    // mask 的尺寸 = 图片在画布逻辑坐标系下的显示尺寸
    const w = Math.max(1, Math.round((img.width || 0) * (img.scaleX || 1)));
    const h = Math.max(1, Math.round((img.height || 0) * (img.scaleY || 1)));

    this.maskCanvas = document.createElement('canvas');
    this.maskCanvas.width = w;
    this.maskCanvas.height = h;
    this.maskCtx = this.maskCanvas.getContext('2d')!;
    this.maskCtx.lineCap = 'round';
    this.maskCtx.lineJoin = 'round';

    // mask image 对齐到目标图片位置（与图片同左上角，不考虑 angle）
    this.maskImage = new FabricImage(
      this.maskCanvas as any,
      {
        left: img.left || 0,
        top: img.top || 0,
        originX: 'left',
        originY: 'top',
        selectable: false,
        evented: false,
        hoverCursor: 'crosshair',
        objectCaching: false,
        excludeFromExport: true,
      } as any
    );
    (this.maskImage as any).id = '__inpaint_mask__';
    this.canvas.add(this.maskImage);
    this.canvas.bringObjectToFront(this.maskImage);
  }

  private refreshMaskDisplay() {
    if (!this.maskImage || !this.maskCanvas) return;
    // 重新设置 element 让 fabric 感知内容变化
    (this.maskImage as any)._element = this.maskCanvas;
    (this.maskImage as any)._originalElement = this.maskCanvas;
    this.maskImage.dirty = true;
  }

  // ==================== 目标图片 ====================

  private findTargetImage(): FabricImage | null {
    const objects = this.canvas.getObjects();
    const img = objects.find((obj: any) => obj.type === 'image' && obj.id !== 'workarea' && obj.id !== '__inpaint_mask__');
    return (img as FabricImage) || null;
  }

  /**
   * 判断一个点是否在目标图片区域内（考虑图片的变换）
   */
  private isInsideImage(point: Point): boolean {
    if (!this.targetImage) return false;
    return this.targetImage.containsPoint(point);
  }

  // ==================== 事件绑定 ====================

  private bindEvents() {
    // 用 fabric 的 mouse:down/up 作为笔画开始/结束判定（方便拿 getPointer）
    this.canvas.on('mouse:down', this.onMouseDown);
    this.canvas.on('mouse:up', this.onMouseUp);
    // rect/lasso 模式还是沿用 fabric 的 mouse:move，预览帧率足够
    this.canvas.on('mouse:move', this.onMouseMove);

    // 原生 pointer 事件：high-frequency 采样，保证 brush/eraser 笔画连续不断笔
    const el = this.getUpperCanvasEl();
    if (el) {
      el.addEventListener('pointerdown', this.onPointerDown);
      el.addEventListener('pointermove', this.onPointerMove);
      el.addEventListener('pointerup', this.onPointerUp);
      el.addEventListener('pointercancel', this.onPointerUp);
      // 光标 UI：在画布容器内的屏幕像素位置 + 进入/离开
      el.addEventListener('mousemove', this.onDomMouseMove);
      el.addEventListener('mouseenter', this.onDomMouseEnter);
      el.addEventListener('mouseleave', this.onDomMouseLeave);
    }
    // 缩放/平移时也要刷新光标尺寸
    this.canvas.on('mouse:wheel', this.onZoomChanged);
    this.canvas.on('after:render', this.onAfterRender);
  }

  private unbindEvents() {
    this.canvas.off('mouse:down', this.onMouseDown);
    this.canvas.off('mouse:up', this.onMouseUp);
    this.canvas.off('mouse:move', this.onMouseMove);
    const el = this.getUpperCanvasEl();
    if (el) {
      el.removeEventListener('pointerdown', this.onPointerDown);
      el.removeEventListener('pointermove', this.onPointerMove);
      el.removeEventListener('pointerup', this.onPointerUp);
      el.removeEventListener('pointercancel', this.onPointerUp);
      el.removeEventListener('mousemove', this.onDomMouseMove);
      el.removeEventListener('mouseenter', this.onDomMouseEnter);
      el.removeEventListener('mouseleave', this.onDomMouseLeave);
    }
    this.canvas.off('mouse:wheel', this.onZoomChanged);
    this.canvas.off('after:render', this.onAfterRender);
    if (this.renderRafId !== null) {
      cancelAnimationFrame(this.renderRafId);
      this.renderRafId = null;
    }
  }

  /**
   * 画布逻辑坐标 -> mask 局部坐标（以图片左上角为原点）
   */
  private toMaskLocal(pointerX: number, pointerY: number): Point {
    const img = this.targetImage!;
    return new Point(pointerX - (img.left || 0), pointerY - (img.top || 0));
  }

  /**
   * mask 局部坐标 -> 画布逻辑坐标（预览对象使用）
   */
  private toCanvasCoord(localX: number, localY: number): { x: number; y: number } {
    const img = this.targetImage!;
    return { x: localX + (img.left || 0), y: localY + (img.top || 0) };
  }

  private onMouseDown = (e: any) => {
    if (!this.isActive || !this.maskCtx) return;
    const pointer = this.canvas.getScenePoint(e.e);
    const canvasPoint = new Point(pointer.x, pointer.y);
    if (!this.isInsideImage(canvasPoint)) return;
    const point = this.toMaskLocal(pointer.x, pointer.y);

    this.isDrawing = true;
    this.lastPoint = point;
    this.startPoint = point;

    if (this.mode === 'brush' || this.mode === 'eraser') {
      // 初始化本次笔画的采样点数组
      this.brushPoints = [point];
      // 缓存起笔前的 mask 快照，后续每帧恢复后重绘整条路径
      if (this.maskCtx && this.maskCanvas) {
        this.strokeBaseImageData = this.maskCtx.getImageData(0, 0, this.maskCanvas.width, this.maskCanvas.height);
      }
      // 直接绘一次（单击也能留下圆点）
      this.flushBrushStroke(false);
      this.refreshMaskDisplay();
      this.scheduleRender();
    } else if (this.mode === 'lasso') {
      this.lassoPath = [point];
    }
  };

  private onMouseMove = (e: any) => {
    // brush/eraser 已由 pointermove 接管，这里只处理 rect/lasso 预览
    if (!this.isActive || !this.isDrawing || !this.maskCtx) return;
    if (this.mode === 'brush' || this.mode === 'eraser') return;
    const pointer = this.canvas.getScenePoint(e.e);
    const point = this.toMaskLocal(pointer.x, pointer.y);

    if (this.mode === 'rect') {
      this.updateRectPreview(point);
    } else if (this.mode === 'lasso') {
      this.lassoPath.push(point);
      this.updateLassoPreview();
    }
  };

  private onMouseUp = (_e: any) => {
    if (!this.isActive || !this.isDrawing) return;
    // brush/eraser 由 pointerup 统一收尾，这里只处理 rect/lasso
    if (this.mode === 'brush' || this.mode === 'eraser') return;
    this.isDrawing = false;

    if (this.mode === 'rect' && this.startPoint && this.lastPoint) {
      const left = Math.min(this.startPoint.x, this.lastPoint.x);
      const top = Math.min(this.startPoint.y, this.lastPoint.y);
      const width = Math.abs(this.lastPoint.x - this.startPoint.x);
      const height = Math.abs(this.lastPoint.y - this.startPoint.y);
      if (width > 0 && height > 0) {
        this.fillRectToMask(left, top, width, height);
      }
      this.clearPreviewObject();
      this.refreshMaskDisplay();
      this.pushSnapshot();
    } else if (this.mode === 'lasso' && this.lassoPath.length > 2) {
      this.fillLassoToMask(this.lassoPath);
      this.clearPreviewObject();
      this.refreshMaskDisplay();
      this.pushSnapshot();
    }

    this.lastPoint = null;
    this.startPoint = null;
    this.lassoPath = [];
    this.canvas.requestRenderAll();
  };

  // ==================== 原生 pointer 事件（brush/eraser 高频采样） ====================

  /**
   * DOM 屏幕坐标 -> fabric 画布逻辑坐标（考虑 viewportTransform）
   */
  private domToCanvasPoint(e: PointerEvent): Point | null {
    const host = this.getUpperCanvasEl();
    if (!host) return null;
    const rect = host.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    // fabric getPointer 的等价实现：用 vpt 逆变换
    const vpt = (this.canvas as any).viewportTransform;
    if (!vpt) return new Point(cx, cy);
    // 逆变换：x_canvas = (cx - e) / a, y_canvas = (cy - f) / d
    const x = (cx - vpt[4]) / vpt[0];
    const y = (cy - vpt[5]) / vpt[3];
    return new Point(x, y);
  }

  private onPointerDown = (e: PointerEvent) => {
    if (!this.isActive) return;
    if (this.mode !== 'brush' && this.mode !== 'eraser') return;
    // 仅主键
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const el = this.getUpperCanvasEl() as HTMLElement | null;
    try {
      el?.setPointerCapture(e.pointerId);
      this.activePointerId = e.pointerId;
    } catch (_) {
      /* ignore */
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isActive || !this.isDrawing || !this.maskCtx) return;
    if (this.mode !== 'brush' && this.mode !== 'eraser') return;
    const canvasPoint = this.domToCanvasPoint(e);
    if (!canvasPoint) return;
    const point = this.toMaskLocal(canvasPoint.x, canvasPoint.y);

    // 合并同帧内的中间点（getCoalescedEvents），进一步提高采样精度
    const coalesced = (e as any).getCoalescedEvents ? ((e as any).getCoalescedEvents() as PointerEvent[]) : null;
    if (coalesced && coalesced.length > 0) {
      for (const ce of coalesced) {
        const cp = this.domToCanvasPoint(ce);
        if (cp) this.pushBrushPoint(this.toMaskLocal(cp.x, cp.y));
      }
    } else {
      this.pushBrushPoint(point);
    }

    this.lastPoint = point;
    this.scheduleRender();
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.isActive || !this.isDrawing) return;
    if (this.mode !== 'brush' && this.mode !== 'eraser') return;
    // 收尾：最后一次平滑渲染
    this.flushBrushStroke(true);
    this.refreshMaskDisplay();
    this.isDrawing = false;
    this.lastPoint = null;
    this.startPoint = null;
    this.brushPoints = [];
    this.strokeBaseImageData = null;

    // 释放 pointer capture
    const el = this.getUpperCanvasEl() as HTMLElement | null;
    if (this.activePointerId !== null && el) {
      try {
        el.releasePointerCapture(this.activePointerId);
      } catch (_) {
        /* ignore */
      }
    }
    this.activePointerId = null;

    this.pushSnapshot();
    this.canvas.requestRenderAll();
  };

  /**
   * 推入一个采样点前先做距离去重，避免原地抝动时重复点过多拖慢 CPU
   */
  private pushBrushPoint(p: Point) {
    const last = this.brushPoints[this.brushPoints.length - 1];
    if (last) {
      const dx = p.x - last.x;
      const dy = p.y - last.y;
      // 距离阈值（mask 坐标系）：short enough 的点可以丢掉。
      // 阈值跟 brushSize 相关，过小的点对曲线平滑无增益。
      const min = Math.max(0.5, this.brushSize * 0.03);
      if (dx * dx + dy * dy < min * min) return;
    }
    this.brushPoints.push(p);
  }

  /**
   * RAF 节流：将近期新增的采样点渲染到 mask，并请求画布重画
   */
  private scheduleRender() {
    if (this.renderRafId !== null) return;
    this.renderRafId = requestAnimationFrame(() => {
      this.renderRafId = null;
      this.flushBrushStroke(false);
      this.refreshMaskDisplay();
      this.canvas.requestRenderAll();
    });
  }

  /**
   * 将当前 brushPoints 整条路径渲染到 mask：
   * 1. 先恢复到起笔前的快照（strokeBaseImageData）
   * 2. 用 quadraticCurveTo 把整条路径一次性画出来
   *
   * 这样的好处（对齐 fabric PencilBrush 的视觉效果）：
   * - 相邻采样点之间完全平滑（贝塞尔曲线）
   * - 半透明不会因为多次 stroke 叠加变深（每帧都是一条完整路径）
   * - 快速拖动时也能连续不断笔（因为不再依赖 fabric mouse:move 节流）
   */
  private flushBrushStroke(_isFinal: boolean) {
    if (!this.maskCtx || !this.maskCanvas) return;
    const pts = this.brushPoints;
    if (pts.length === 0) return;
    const ctx = this.maskCtx;

    // 1. 恢复到起笔前的 mask 状态
    if (this.strokeBaseImageData) {
      ctx.putImageData(this.strokeBaseImageData, 0, 0);
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = this.brushSize;
    if (this.mode === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.fillStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = MASK_COLOR;
      ctx.fillStyle = MASK_COLOR;
    }

    // 2. 单点：画个圆点
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, this.brushSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // 3. 两点：直线
    if (pts.length === 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 4. 多点：quadraticCurveTo 平滑（PencilBrush 算法）
    //    从 p0 -> mid(p0,p1) 起笔，依次用 (pi 作为控制点，mid(pi,pi+1) 作为终点) 画曲线
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const cur = pts[i];
      const next = pts[i + 1];
      const midX = (cur.x + next.x) / 2;
      const midY = (cur.y + next.y) / 2;
      ctx.quadraticCurveTo(cur.x, cur.y, midX, midY);
    }
    // 最后一段直线到终点，保证收笔点准确
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();
  }

  // ==================== 绘制到 mask buffer（rect / lasso） ====================

  private fillRectToMask(left: number, top: number, width: number, height: number) {
    if (!this.maskCtx) return;
    const ctx = this.maskCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = MASK_COLOR;
    ctx.fillRect(left, top, width, height);
    ctx.restore();
  }

  private fillLassoToMask(path: Point[]) {
    if (!this.maskCtx || path.length < 3) return;
    const ctx = this.maskCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = MASK_COLOR;
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) {
      ctx.lineTo(path[i].x, path[i].y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ==================== 框选 / 圈选 预览 ====================

  private updateRectPreview(endPoint: Point) {
    if (!this.startPoint) return;
    // 局部坐标
    const localLeft = Math.min(this.startPoint.x, endPoint.x);
    const localTop = Math.min(this.startPoint.y, endPoint.y);
    const width = Math.abs(endPoint.x - this.startPoint.x);
    const height = Math.abs(endPoint.y - this.startPoint.y);
    this.lastPoint = endPoint;

    // 预览对象使用画布坐标
    const canvasPos = this.toCanvasCoord(localLeft, localTop);

    if (this.previewObject && this.previewObject.type === 'rect') {
      this.previewObject.set({ left: canvasPos.x, top: canvasPos.y, width, height, scaleX: 1, scaleY: 1 });
      this.previewObject.setCoords();
    } else {
      this.clearPreviewObject();
      this.previewObject = new Rect({
        left: canvasPos.x,
        top: canvasPos.y,
        width,
        height,
        fill: MASK_COLOR,
        stroke: MASK_STROKE,
        strokeWidth: 1,
        strokeDashArray: [4, 4],
        selectable: false,
        evented: false,
        objectCaching: false,
        excludeFromExport: true,
      } as any);
      const rect = this.previewObject;
      this.canvas.add(rect);
      if (this.maskImage) this.canvas.bringObjectToFront(this.maskImage);
    }
    this.canvas.requestRenderAll();
  }

  private updateLassoPreview() {
    if (this.lassoPath.length < 2) return;
    // Polyline 使用画布坐标
    const points = this.lassoPath.map(p => this.toCanvasCoord(p.x, p.y));
    if (this.previewObject) {
      this.canvas.remove(this.previewObject);
      this.previewObject = null;
    }
    // 圈选预览：只画线，不填充（fill: '' 走 fabric 的"无填充"分支，避免默认黑色填充）
    // 用户松开鼠标后，再由 fillLassoToMask 一次性 closePath + fill
    const poly = new Polyline(points, {
      fill: '',
      stroke: MASK_STROKE,
      strokeWidth: 2,
      strokeDashArray: [4, 4],
      strokeLineCap: 'round',
      strokeLineJoin: 'round',
      selectable: false,
      evented: false,
      objectCaching: false,
      excludeFromExport: true,
    } as any);
    this.previewObject = poly;
    this.canvas.add(poly);
    if (this.maskImage) this.canvas.bringObjectToFront(this.maskImage);
    this.canvas.requestRenderAll();
  }

  private clearPreviewObject() {
    if (this.previewObject) {
      this.canvas.remove(this.previewObject);
      this.previewObject = null;
    }
  }

  // ==================== 历史快照 ====================

  private pushSnapshot() {
    if (!this.maskCtx || !this.maskCanvas) return;
    const snapshot = this.maskCtx.getImageData(0, 0, this.maskCanvas.width, this.maskCanvas.height);
    this.undoStack.push(snapshot);
    if (this.undoStack.length > this.maxHistorySize) {
      this.undoStack.shift();
    }
    // 新操作清空 redo 栈
    this.redoStack = [];
    this.emitStatus();
  }

  private emitStatus() {
    const { canUndo, canRedo } = this.getHistoryStatus();
    this.editor.emit?.('inpaint:status', { canUndo, canRedo, active: this.isActive });
  }

  /**
   * 全局 undo/redo 发生后的同步钩子（仅在消除笔激活时注册）
   *
   * 背景：HistoryHandler.restore 会先 clear() 再 enlivenObjects + add()，
   * 画布上原来的 fabric.Image 实例被"换成"了一个反序列化出来的新实例；
   * 但 InpaintHandler 持有的 targetImage / lockedObjectsState 都还是旧引用。
   * 导致：
   *  - 新实例默认 selectable=true，用户一点就选中（Bug 现象）
   *  - mask 图层（excludeFromExport=true，不存进 history）也不在画布上了
   *
   * 同步策略：重新查找目标图片 → 重建锁定状态 → 重建 mask 图层。
   * 已有的笔画 undoStack 在图片被替换后已失去意义，这里顺带清空。
   */
  private onGlobalHistoryChanged = () => {
    if (!this.isActive) return;

    // 1. 重新定位目标图片（取画布上的第一张非 workarea / 非 mask 的图片）
    const newTarget = this.findTargetImage();
    if (!newTarget) return;

    // 若目标没变（例如 undo 的是其他无关操作），也要检查一下交互状态是否还锁着，
    // 保险起见统一重新 apply 一次。
    this.targetImage = newTarget;

    // 2. 重新记录"原始状态"（用于 deactivate 时恢复）
    this.imageOriginalState = {
      selectable: true,
      hasControls: true,
      evented: true,
      hoverCursor: this.imageOriginalState?.hoverCursor ?? 'default',
    };

    // 3. 对新的目标图片重新上锁
    newTarget.set({
      selectable: false,
      hasControls: false,
      evented: false,
      hoverCursor: 'crosshair',
    });
    newTarget.setCoords();

    // 4. 重新锁定其他对象（restore 出来的其他对象也会是新实例）
    this.lockedObjectsState = [];
    this.canvas.getObjects().forEach(obj => {
      if (obj === this.targetImage) return;
      if ((obj as any).id === 'workarea') return;
      if ((obj as any).id === '__inpaint_mask__') return;
      this.lockedObjectsState.push({
        obj,
        selectable: obj.selectable ?? true,
        evented: obj.evented ?? true,
      });
      obj.set({ selectable: false, evented: false });
    });

    // 5. 若画布上已经没有取消选中，显式 discard 一次
    this.canvas.discardActiveObject();

    // 6. 旧的 mask 图层已被 HistoryHandler.clear() 扫掉，重建
    if (this.maskImage) {
      // 防御：如果 mask 还在画布上（通常不会），先移除
      this.canvas.remove(this.maskImage);
      this.maskImage = null;
    }
    this.maskCanvas = null;
    this.maskCtx = null;
    this.initMaskCanvas();

    // 7. 笔画级 undo/redo 栈基于旧 mask 像素数据，对新图已无意义
    this.undoStack = [];
    this.redoStack = [];
    this.pushSnapshot();

    this.canvas.requestRenderAll();
  };

  // ==================== 自定义圆形光标 ====================

  /**
   * 拿到 fabric 的 upper-canvas DOM（fabric 把事件都绑在这张画布上）
   */
  private getUpperCanvasEl(): HTMLElement | null {
    // fabric v6: canvas.upperCanvasEl
    return (this.canvas as any).upperCanvasEl || (this.canvas as any).wrapperEl || null;
  }

  private initBrushCursor() {
    const host = this.getUpperCanvasEl();
    if (!host) return;
    // 确保 host 的父容器是 relative，这样 absolute 定位的光标才能贴住
    const parent = host.parentElement;
    if (parent && getComputedStyle(parent).position === 'static') {
      parent.style.position = 'relative';
    }
    const el = document.createElement('div');
    el.style.position = 'absolute';
    el.style.pointerEvents = 'none';
    el.style.borderRadius = '50%';
    el.style.boxSizing = 'border-box';
    el.style.transform = 'translate(-50%, -50%)';
    el.style.left = '-9999px';
    el.style.top = '-9999px';
    el.style.zIndex = '9999';
    el.style.transition = 'width 80ms linear, height 80ms linear';
    parent?.appendChild(el);
    this.cursorEl = el;
    this.updateBrushCursorStyle();
  }

  private destroyBrushCursor() {
    if (this.cursorEl && this.cursorEl.parentElement) {
      this.cursorEl.parentElement.removeChild(this.cursorEl);
    }
    this.cursorEl = null;
    this.cursorVisible = false;
  }

  /**
   * 根据当前 mode、brushSize、画布 zoom 更新圆形样式
   */
  private updateBrushCursorStyle() {
    if (!this.cursorEl) return;
    const zoom = this.canvas.getZoom?.() ?? 1;
    const px = Math.max(2, this.brushSize * zoom);
    this.cursorEl.style.width = `${px}px`;
    this.cursorEl.style.height = `${px}px`;
    if (this.mode === 'eraser') {
      this.cursorEl.style.background = 'rgba(255, 255, 255, 0.2)';
      this.cursorEl.style.border = '1.5px dashed rgba(0, 0, 0, 0.75)';
    } else {
      this.cursorEl.style.background = 'rgba(59, 130, 246, 0.25)';
      this.cursorEl.style.border = '1.5px solid rgba(59, 130, 246, 0.95)';
    }
  }

  /**
   * 是否为"需要显示圆形光标"的模式
   */
  private isBrushLikeMode() {
    return this.mode === 'brush' || this.mode === 'eraser';
  }

  /**
   * 统一应用 cursor：默认让系统箭头显示，在 onDomMouseMove 中根据是否在图片内动态切换
   */
  private applyCursor() {
    const isBrush = this.isBrushLikeMode();
    // brush/eraser 默认也用 default（系统箭头），只在入图片后才隐藏为圆形
    // rect/lasso 用 crosshair
    const cursor = isBrush ? 'default' : 'crosshair';
    this.canvas.defaultCursor = cursor;
    this.canvas.hoverCursor = cursor;
    this.canvas.freeDrawingCursor = cursor;
    // 给 upper canvas 一个兜底，避免 fabric 有时不同步
    const el = this.getUpperCanvasEl();
    if (el) el.style.cursor = cursor;
    // 切到非 brush 模式时，隐藏圆形
    if (!isBrush && this.cursorEl) {
      this.cursorEl.style.display = 'none';
      this.cursorVisible = false;
    } else if (this.cursorEl) {
      this.cursorEl.style.display = '';
    }
  }

  private onDomMouseMove = (e: MouseEvent) => {
    if (!this.isActive || !this.cursorEl || !this.isBrushLikeMode()) return;
    const host = this.getUpperCanvasEl();
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 判断鼠标是否在目标图片内
    const pointer = this.canvas.getScenePoint(e);
    const inImg = this.targetImage ? this.targetImage.containsPoint(new Point(pointer.x, pointer.y)) : false;

    if (inImg) {
      // 在图片内：隐藏系统箭头，显示圆形光标
      if (host.style.cursor !== 'none') host.style.cursor = 'none';
      if (!this.cursorVisible) {
        this.cursorEl.style.display = '';
        this.cursorVisible = true;
      }
      this.cursorEl.style.left = `${x}px`;
      this.cursorEl.style.top = `${y}px`;
    } else {
      // 在图片外：恢复系统箭头，隐藏圆形
      if (host.style.cursor !== 'default') host.style.cursor = 'default';
      if (this.cursorVisible) {
        this.cursorEl.style.display = 'none';
        this.cursorVisible = false;
      }
    }
  };

  private onDomMouseEnter = () => {
    if (!this.isActive || !this.isBrushLikeMode()) return;
    this.updateBrushCursorStyle();
  };

  private onDomMouseLeave = () => {
    if (this.cursorEl) {
      this.cursorEl.style.display = 'none';
      this.cursorVisible = false;
    }
    // 鼠标离开画布，恢复默认箭头，避免停留在 none
    const host = this.getUpperCanvasEl();
    if (host && this.isBrushLikeMode()) host.style.cursor = 'default';
  };

  private onZoomChanged = () => {
    this.updateBrushCursorStyle();
  };

  // 画布渲染后也更新一次（比如外部程序化改变 zoom/viewport 时）
  private onAfterRender = () => {
    // 轻量更新：只同步尺寸
    if (!this.cursorEl || !this.isBrushLikeMode()) return;
    const zoom = this.canvas.getZoom?.() ?? 1;
    const px = Math.max(2, this.brushSize * zoom);
    if (this.cursorEl.style.width !== `${px}px`) {
      this.cursorEl.style.width = `${px}px`;
      this.cursorEl.style.height = `${px}px`;
    }
  };

  // ==================== getter ====================

  get active() {
    return this.isActive;
  }

  get currentMode() {
    return this.mode;
  }
}

export default InpaintHandler;
