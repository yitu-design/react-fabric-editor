import { TEvent, TPointerEvent, ModifiedEvent, Point, Textbox, TPointerEventInfo } from 'fabric';

import Base from './Base';
import { HandlersOptions } from '../interface';
import shourcutsManager from '../utils/shourcutsManager';
// import { PROPERTIES_TO_INCLUDE } from '../constants';

class EventHandler extends Base {
  constructor(props: HandlersOptions) {
    super(props);
    this.initialize();
  }

  private initialize() {
    this.canvas.wrapperEl.tabIndex = 1;
    this.canvas.wrapperEl.style.outline = 'none';

    this.canvas.on({
      'selection:created': this.handleSelection,
      'selection:updated': this.handleSelection,
      'selection:cleared': this.handleSelection,
      // 'mouse:down': this.onMouseDown,
      'mouse:wheel': this.onMouseWheel,
      'mouse:over': this.onMouseOver,
      'mouse:out': this.onMouseOut,
      'object:modified': this.objectModified,
    });

    this.canvas.wrapperEl.addEventListener('keydown', this.onKeyDown.bind(this), false);
  }

  // 画线
  private roundRect = (x: number, y: number, w: number, h: number, radius: number) => {
    const ctx = this.canvas.getContext();
    const r = x + w;
    const b = y + h;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(r - radius, y);
    ctx.quadraticCurveTo(r, y, r, y + radius);
    ctx.lineTo(r, y + h - radius);
    ctx.quadraticCurveTo(r, b, r - radius, b);
    ctx.lineTo(x + radius, b);
    ctx.quadraticCurveTo(x, b, x, b - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.stroke();
    ctx.fillStyle = '#000';
    ctx.fill();
  };

  destroy() {
    this.canvas.off({
      'selection:created': this.handleSelection,
      'selection:updated': this.handleSelection,
      'selection:cleared': this.handleSelection,
      // 'mouse:down': this.onMouseDown,
      'mouse:wheel': this.onMouseWheel,
      'mouse:over': this.onMouseOver,
      'mouse:out': this.onMouseOut,
      'object:modified': this.objectModified,
    });

    this.canvas.wrapperEl.removeEventListener('keydown', this.onKeyDown.bind(this));
  }

  objectModified = (event: ModifiedEvent<TPointerEvent>) => {
    const { target } = event;
    if (event.action === 'cropimage') {
      this.editor.imageCropHandler.cropDone(target.toJSON());
      return;
    }
    // 不是裁剪模式都监听
    if (!this.editor.imageCropHandler.isCroping()) {
      if (target instanceof Textbox) {
        this.scaleTextbox(target);
      }
      this.editor.historyHandler.save('modified');
    }
  };

  onMouseOver = (event: TPointerEventInfo) => {
    const target = event.target;
    // 判断是不是裁剪模式
    const isCroping = this.editor.imageCropHandler.isCroping();
    if (target && target.id !== 'workarea' && !isCroping) {
      const ctx = this.canvas.getContext();
      let drawText = '双击编辑文字';
      if (target.type === 'textbox') {
        const vpt = this.canvas.viewportTransform;
        // 获取对象坐标（不含 viewport 变换）
        const bound = target.getBoundingRect();
        // 应用 viewport 变换后的实际屏幕坐标
        const left = bound.left * vpt[0] + vpt[4];
        const top = bound.top * vpt[3] + vpt[5];
        const tooltipPadding = 17.5;
        const tooltipHeight = 30;
        const tooltipGap = 10;

        ctx.save();
        ctx.font = '14px Microsoft YaHei';
        const { width } = ctx.measureText(drawText);
        const tooltipWidth = width + tooltipPadding * 2;
        const tooltipX = left;
        const tooltipY = top - tooltipHeight - tooltipGap;

        this.roundRect(tooltipX, tooltipY, tooltipWidth, tooltipHeight, 4);
        ctx.fillStyle = '#fff';
        ctx.textBaseline = 'top';
        ctx.fillText(drawText, tooltipX + tooltipPadding, tooltipY + 8);
        ctx.restore();
      }

      target._renderControls(ctx, { hasControls: false });
    }
  };

  onMouseOut = () => {
    this.canvas.renderAll();
  };

  onMouseWheel = (opt: TEvent<WheelEvent>) => {
    const event = opt.e;

    // 按住了 ctrl 键，进行缩放
    if (shourcutsManager.isCtrlKey(event)) {
      // 判断滚轮方向，实现放大和缩小
      if (event.deltaY < 0) {
        this.editor.zoomHandler.zoomIn(opt);
      } else {
        this.editor.zoomHandler.zoomOut(opt);
      }
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const isOutsideViewport = this.editor.zoomHandler.isOutsideViewport;
    // 如果超过了画布范围，就上下左右移动
    if (!isOutsideViewport) {
      return;
    }

    const moverX = -event.deltaX;
    const moverY = -event.deltaY;
    // const half = 2;

    const workarea = this.editor.workareaHandler.getWorkarea();
    if (!workarea) return;

    // 获取视口变换矩阵，计算 workarea 在视口中的实际位置
    const vpt = this.canvas.viewportTransform;
    const zoom = this.canvas.getZoom();
    // workarea 在视口中的位置
    const workareaLeft = workarea.left! * zoom + vpt[4];
    const workareaTop = workarea.top! * zoom + vpt[5];
    const workareaWidth = workarea.width! * workarea.scaleX! * zoom;
    const workareaHeight = workarea.height! * workarea.scaleY! * zoom;

    const canvasHalfWidth = this.canvas.width / 2;
    const canvasHalfHeight = this.canvas.height / 2;

    // 左侧超出：向左移动时，workarea 右边缘不能小于 canvas 宽度的一半
    if (moverX < 0 && workareaLeft + workareaWidth - canvasHalfWidth + moverX < 0) {
      return;
    }

    // 右侧超出：向右移动时，workarea 左边缘不能大于 canvas 宽度的一半
    if (moverX > 0 && workareaLeft + moverX > canvasHalfWidth) {
      return;
    }

    // 顶部超出：向上移动时，workarea 底边缘不能小于 canvas 高度的一半
    if (moverY < 0 && workareaTop + workareaHeight - canvasHalfHeight + moverY < 0) {
      return;
    }

    // 底部超出：向下移动时，workarea 顶边缘不能大于 canvas 高度的一半
    if (moverY > 0 && workareaTop + moverY > canvasHalfHeight) {
      return;
    }

    const delta = new Point(moverX, moverY);
    this.canvas.relativePan(delta);
    this.canvas.requestRenderAll();
  };

  handleSelection = (target: Partial<TEvent<TPointerEvent>>) => {
    if (!this.canvas) throw TypeError('还未初始化 canvas');
    console.log('handleSelection --->', target);
    const activeObjects = this.canvas.getActiveObjects();
    console.log('activeObjects --->', activeObjects);
    // 过滤掉 id 为 undefined 的对象
    const activeIds = activeObjects.map(e => e.id).filter((id): id is string => id !== undefined);
    if (activeIds.length > 0) {
      this.state.setActiveObject(activeIds);
    } else {
      this.state.setActiveObject([]);
    }
  };

  onKeyDown(event: KeyboardEvent) {
    if (shourcutsManager.isDelete(event)) {
      event.preventDefault();
      this.editor.objectsHandler.remove();
    } else if (shourcutsManager.isCtrlA(event)) {
      event.preventDefault();
      this.editor.objectsHandler.select();
    }
  }

  // private onMouseDown(event: TPointerEventInfo<TPointerEvent>) {
  //   console.log('onMouseDown --->', event);
  // }

  private scaleTextbox = (target: Textbox) => {
    const { fontSize, width, scaleX } = target;
    target.set({
      fontSize: fontSize! * scaleX!,
      width: width! * scaleX!,
      scaleX: 1,
      scaleY: 1,
    });
    // TODO:带修复
    this.editor.emit('textbox:modified', { target, action: 'text:scale' });
  };
}

export default EventHandler;
