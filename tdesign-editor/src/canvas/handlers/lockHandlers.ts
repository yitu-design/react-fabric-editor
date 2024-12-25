import { fabric } from 'fabric';
import { SelectEvent } from '../utils/types';
import Handlers from './handlers';

enum ItypeKey {
  lockMovementX = 'lockMovementX',
  lockMovementY = 'lockMovementY',
  lockRotation = 'lockRotation',
  lockScalingX = 'lockScalingX',
  lockScalingY = 'lockScalingY',
}

class LockHandlers {
  constructor(private handlers: Handlers) {
    this._init();
  }

  _init() {}

  lock() {
    const activeObject = this.handlers.canvas.getActiveObject();
    if (activeObject.type !== 'activeSelection') {
      Object.values(ItypeKey).forEach((key: ItypeKey) => {
        activeObject[key] = true;
      });
      activeObject.hasControls = false;
      if (activeObject.type === 'textbox') {
        (activeObject as fabric.Textbox).editable = false;
      }
    } else {
      const activeSelection = activeObject as fabric.ActiveSelection;
      activeObject.lockMovementX = true;
      activeObject.lockMovementY = true;
      activeObject.hasControls = false;
      activeSelection.forEachObject((currentObj) => {
        Object.values(ItypeKey).forEach((key: ItypeKey) => {
          currentObj[key] = true;
        });
        if (currentObj.type === 'textbox') {
          (currentObj as fabric.Textbox).editable = false;
        }
      });
    }
    this.handlers.canvas.renderAll();
    this.handlers.event.emit(SelectEvent.UPDATA, Math.random());
  }

  unLock() {
    const activeObject = this.handlers.canvas.getActiveObject();
    if (activeObject.type !== 'activeSelection') {
      activeObject.hasControls = true;
      activeObject.selectable = true;
      activeObject.evented = true;
      Object.values(ItypeKey).forEach((key: ItypeKey) => {
        activeObject[key] = false;
      });
      if (activeObject.type === 'textbox') {
        (activeObject as fabric.Textbox).editable = true;
      }
    } else {
      const activeSelection = activeObject as fabric.ActiveSelection;
      activeObject.lockMovementX = false;
      activeObject.lockMovementY = false;
      activeObject.hasControls = true;
      activeSelection.forEachObject((currentObj) => {
        Object.values(ItypeKey).forEach((key: ItypeKey) => {
          currentObj[key] = false;
        });
        if (currentObj.type === 'textbox') {
          (currentObj as fabric.Textbox).editable = true;
        }
      });
    }

    this.handlers.canvas.renderAll();
    this.handlers.event.emit(SelectEvent.UPDATA, Math.random());
  }
}

export default LockHandlers;
