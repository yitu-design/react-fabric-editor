import { fabric } from 'fabric';
import Handlers from './handlers';

class AlignHandlers {
  constructor(private handlers: Handlers) {}

  center(workarea: fabric.Rect, object: fabric.Object) {
    const center = workarea.getCenterPoint();
    return this.handlers.canvas._centerObject(object, center);
  }

  centerV(workarea: fabric.Rect, object: fabric.Object) {
    return this.handlers.canvas._centerObject(
      object,
      new fabric.Point(object.getCenterPoint().x, workarea.getCenterPoint().y),
    );
  }

  centerH(workarea: fabric.Rect, object: fabric.Object) {
    return this.handlers.canvas._centerObject(
      object,
      new fabric.Point(workarea.getCenterPoint().x, object.getCenterPoint().y),
    );
  }

  position(name: 'centerH' | 'center' | 'centerV', object?: fabric.Object) {
    const anignType = ['centerH', 'center', 'centerV'];
    const activeObject = object || this.handlers.canvas.getActiveObject();
    if (anignType.includes(name) && activeObject) {
      const defaultWorkarea = this.handlers.canvas.getObjects().find((item) => item.id === 'workarea');
      if (defaultWorkarea) {
        this[name](defaultWorkarea, activeObject);
      }
      this.handlers.canvas.renderAll();
    }
  }

  // 左对齐（单选跟多选有区别）
  left() {
    const { canvas } = this.handlers;
    const activeObject = canvas.getActiveObject();
    const workarea = this.handlers.workareaHandlers.workarea;
    if (activeObject) {
      if (activeObject.type === 'activeSelection') {
        const selectObjects = canvas.getActiveObjects();
        const { left = 0 } = activeObject;
        canvas.discardActiveObject();
        selectObjects.forEach((item) => {
          const bounding = item.getBoundingRect(true);
          item.set({
            left: left - bounding.left + Number(item.left),
          });
          item.setCoords();
        });
        const activeSelection = new fabric.ActiveSelection(selectObjects, {
          canvas: canvas,
        });
        canvas.setActiveObject(activeSelection);
      } else {
        activeObject.left = workarea.left;
      }
      this.handlers.canvas.renderAll();
    }
  }

  // 右对齐
  right() {
    const activeObject = this.handlers.canvas.getActiveObject();
    const workarea = this.handlers.workareaHandlers.workarea;
    if (activeObject) {
      if (activeObject.type === 'activeSelection') {
      } else {
        activeObject.left =
          workarea.left + workarea.width - activeObject.width * activeObject.scaleX - activeObject.strokeWidth;
      }
      this.handlers.canvas.renderAll();
    }
  }
  // 垂直对齐
  ycenter() {
    const activeObject = this.handlers.canvas.getActiveObject();
    const workarea = this.handlers.workareaHandlers.workarea;
    if (activeObject) {
      if (activeObject.type === 'activeSelection') {
      } else {
        this.centerH(workarea, activeObject);
      }
      this.handlers.canvas.renderAll();
    }
  }

  // 顶部对齐
  top() {
    const activeObject = this.handlers.canvas.getActiveObject();
    const workarea = this.handlers.workareaHandlers.workarea;
    if (activeObject) {
      if (activeObject.type === 'activeSelection') {
      } else {
        activeObject.top = workarea.top;
      }
      this.handlers.canvas.renderAll();
    }
  }

  // 水平对齐
  xcenter() {
    const activeObject = this.handlers.canvas.getActiveObject();
    const workarea = this.handlers.workareaHandlers.workarea;
    if (activeObject) {
      if (activeObject.type === 'activeSelection') {
      } else {
        this.centerV(workarea, activeObject);
      }
      this.handlers.canvas.renderAll();
    }
  }

  // 底部对齐
  bottom() {
    const activeObject = this.handlers.canvas.getActiveObject();
    const workarea = this.handlers.workareaHandlers.workarea;
    if (activeObject) {
      if (activeObject.type === 'activeSelection') {
      } else {
        activeObject.top =
          workarea.top + workarea.height - activeObject.height * activeObject.scaleY - activeObject.strokeWidth;
      }
      this.handlers.canvas.renderAll();
    }
  }
}

export default AlignHandlers;
