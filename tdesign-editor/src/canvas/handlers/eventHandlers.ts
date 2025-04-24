/**
 * 1. 处理一些键盘事件
 * 2. 处理一些画布事件
 */
import Handlers from './handlers';
import { SelectEvent } from '../utils/types';

class EventHandlers {
  constructor(private handlers: Handlers) {
    const { moving, beforeRender, afterRender, modified, scaling } = this;
    const { canvas } = this.handlers;

    canvas.on('object:moving', moving.bind(this));
    canvas.on('object:modified', modified.bind(this));
    canvas.on('object:scaling', scaling.bind(this));
    // canvas.on('object:added', added.bind(this));
    // canvas.on('object:removed', removed.bind(this));
    // canvas.on('object:skewing', skewing.bind(this));
    canvas.on('after:render', afterRender.bind(this));
    canvas.on('before:render', beforeRender.bind(this));

    // 绑定键盘事件
    this.attachEventListener();
  }

  attachEventListener() {
    this.handlers.canvas.wrapperEl.tabIndex = 1000;
    document.addEventListener('keydown', this.keydown.bind(this), false);
  }

  keydown(e) {
    if (this.handlers.canvas.wrapperEl !== document.activeElement) {
      return false;
    }
    // 删除
    (46 !== e.keyCode && 8 !== e.keyCode) || this.handlers.remove();
  }

  beforeRender() {}

  afterRender() {}

  moving() {
    // console.log('moving');
  }
  // 只要是画布内的修改：缩放、移动、旋转、文案编辑 等都会触发
  modified() {
    // console.log('modified');
    this.handlers.historyHandlers.save('modified');
    this.handlers.event.emit(SelectEvent.UPDATE, Math.random());
  }
  scaling() {
    // console.log('scaling');
  }
}

export default EventHandlers;
