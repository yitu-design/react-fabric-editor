import Handlers from './handlers';

class EventHandlers {
  constructor(private handlers: Handlers) {
    const { moving, beforeRender, afterRender, selectionUpdated } = this;
    const { canvas } = this.handlers;

    canvas.on('selection:created', this.selectionUpdated.bind(this));
    canvas.on('selection:updated', this.selectionUpdated.bind(this));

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

  moving() {}

  beforeRender() {}

  afterRender() {}

  private selectionUpdated() {
    const { canvas } = this.handlers;
    // 多选的时候排除被锁定的元素
    const activeObject = canvas.getActiveObject() as fabric.ActiveSelection;

    if (activeObject.type === 'activeSelection') {
      activeObject.forEachObject((item) => {
        const isLock = item.lockMovementX;
        if (isLock) {
          activeObject.removeWithUpdate(item);
          canvas.renderAll();
        }
      });
    }
  }
}

export default EventHandlers;
