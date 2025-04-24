/**
 * 锁定处理程序
 * 1. 锁定元素
 * 2. 解锁元素
 * 3. 渲染角点
 * 4. 控制角点可见性
 */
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

enum IControlKey {
  bl = 'bl',
  br = 'br',
  mb = 'mb',
  ml = 'ml',
  mr = 'mr',
  mt = 'mt',
  tl = 'tl',
  tr = 'tr',
  mtr = 'mtr',
  lock = 'lock',
}

class LockHandlers {
  constructor(private handlers: Handlers) {
    this._init();
  }

  _init() {
    const { canvas } = this.handlers;
    canvas.on('selection:created', () => this.renderCornerByActiveObj());
    canvas.on('selection:updated', () => this.renderCornerByActiveObj());

    // 鼠标框选不能多选锁定元素
    fabric.Canvas.prototype._groupSelectedObjects = function (e: any) {
      const group = this._collectObjects(e);
      let aGroup;

      for (let i = group.length - 1; i >= 0; i--) {
        if (group[i].lockMovementX) {
          group.splice(i, 1);
        }
      }

      // do not create group for 1 element only
      if (group.length === 1) {
        this.setActiveObject(group[0], e);
      } else if (group.length > 1) {
        aGroup = new fabric.ActiveSelection(group.reverse(), {
          canvas: this,
        });
        this.setActiveObject(aGroup, e);
      }
    };

    // shift+左键点选不能多选锁定元素
    fabric.Canvas.prototype._handleGrouping = function (e: any, target: fabric.Object) {
      const activeObject = this._activeObject;
      // avoid multi select when shift click on a corner
      if (activeObject.__corner) {
        return;
      }

      if (target.lockMovementX) return;
      if (activeObject.lockMovementX) return;

      if (target === activeObject) {
        // if it's a group, find target again, using activeGroup objects
        target = this.findTarget(e, true);
        // if even object is not found or we are on activeObjectCorner, bail out
        if (!target || !target.selectable) {
          return;
        }
        if (target.lockMovementX) return;
      }
      if (activeObject && activeObject.type === 'activeSelection') {
        this._updateActiveSelection(target, e);
      } else {
        this._createActiveSelection(target, e);
      }
    };
  }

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

    this.handlers.historyHandlers.save('lock');
    this.handlers.event.emit(SelectEvent.UPDATE, Math.random());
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

    this.handlers.historyHandlers.save('unlock');
    this.handlers.event.emit(SelectEvent.UPDATE, Math.random());
  }

  renderCornerByActiveObj() {
    const actives = this.handlers.canvas.getActiveObjects();
    if (actives && actives.length === 1) {
      const active = actives[0];
      this.controlCornersVisible(active);
    } else if (actives && actives.length > 1) {
      const active = this.handlers.canvas.getActiveObject();
      if (active) {
        this.controlCornersVisible(active);
      }
    }
  }

  controlCornersVisible(obj: fabric.Object) {
    const isLocked = obj.lockMovementX;
    Object.values(IControlKey).forEach((key: IControlKey) => {
      if (key === IControlKey.lock) {
        obj.setControlVisible(key, isLocked);
      } else {
        obj.setControlVisible(key, !isLocked);
      }
    });
  }
}

export default LockHandlers;
