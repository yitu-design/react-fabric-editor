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
    console.log('modified --->', event);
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
      this.handleZoom(event);
      return;
    }

    const isOutsideViewport = this.editor.zoomHandler.isOutsideViewport;
    // 如果超过了画布范围，就上下左右移动
    if (!isOutsideViewport) {
      return;
    }

    const moverX = -event.deltaX;
    const moverY = -event.deltaY;
    const half = 2;

    const workarea = this.editor.workareaHandler.workarea;
    const boundingRect = workarea.getBoundingRect();
    console.log(moverX, moverY, boundingRect);
    console.log(this.canvas.width);

    // 左侧超出返回
    // if (moverX < 0 && boundingRect.left + (boundingRect.width - this.canvas.width / half) < 0) {
    //   return;
    // }

    // // 右侧超出返回
    // if (moverX > 0 && boundingRect.left > this.canvas.width / half) {
    //   return;
    // }

    // // 头部超出返回
    // if (moverY < 0 && boundingRect.top + (boundingRect.height - this.canvas.height / half) < 0) {
    //   return;
    // }

    // // 底部超出返回
    // if (moverY > 0 && boundingRect.top > this.canvas.height / half) {
    //   return;
    // }

    const delta = new Point(moverX, moverY);
    this.canvas.relativePan(delta);
    this.canvas.requestRenderAll();
  };

  handleZoom = (event: WheelEvent) => {
    const delta = event.deltaY;
    let zoomRatio = this.canvas.getZoom();
    if (delta > 0) {
      zoomRatio *= 0.999 ** delta;
    } else {
      zoomRatio *= 0.999 ** delta;
    }
    this.editor.zoomHandler.zoomToPoint(new Point(this.canvas.getWidth() / 2, this.canvas.getHeight() / 2), zoomRatio);
    event.preventDefault();
    event.stopPropagation();
  };

  handleSelection = (target: Partial<TEvent<TPointerEvent>>) => {
    if (!this.canvas) throw TypeError('还未初始化 canvas');
    console.log('handleSelection --->', target);
    const activeObjects = this.canvas.getActiveObjects();
    console.log('activeObjects --->', activeObjects);
    // // 设置激活对象，不是靠emit来触发的
    // this.state.setActiveObject(activeObjects.map(e => e.id));
    if (activeObjects && activeObjects.length === 1) {
      if (activeObjects[0].id) {
        this.state.setActiveObject(activeObjects.map(e => e.id));
      }
    } else if (activeObjects && activeObjects.length > 1) {
      this.state.setActiveObject(activeObjects.map(e => e.id));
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
