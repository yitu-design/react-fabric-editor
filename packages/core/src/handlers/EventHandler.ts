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
      'mouse:down': this.onMouseDown,
      'mouse:wheel': this.onMouseWheel,
      'object:modified': this.objectModified,
    });

    this.canvas.wrapperEl.addEventListener('keydown', this.onKeyDown.bind(this), false);
  }

  destroy() {
    this.canvas.off({
      'selection:created': this.handleSelection,
      'selection:updated': this.handleSelection,
      'selection:cleared': this.handleSelection,
      'mouse:down': this.onMouseDown,
      'mouse:wheel': this.onMouseWheel,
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

  onMouseWheel = (opt: TEvent<WheelEvent>) => {
    const event = opt.e;

    // 按住了 ctrl 键，进行缩放
    if (shourcutsManager.isCtrlKey(event)) {
      // this.handleZoom(event);
      // console.log(event.deltaY, '123');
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

  // handleZoom = (event: WheelEvent) => {
  //   // const delta = event.deltaY;
  //   // let zoomRatio = this.canvas.getZoom();
  //   // if (delta > 0) {
  //   //   zoomRatio *= 0.999 ** delta;
  //   // } else {
  //   //   zoomRatio *= 0.999 ** delta;
  //   // }
  //   // this.editor.zoomHandler.zoomToPoint(new Point(this.canvas.getWidth() / 2, this.canvas.getHeight() / 2), zoomRatio);
  //   // event.preventDefault();
  //   // event.stopPropagation();
  // };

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
    }
  }

  private onMouseDown(event: TPointerEventInfo<TPointerEvent>) {
    console.log('onMouseDown --->', event);
  }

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
