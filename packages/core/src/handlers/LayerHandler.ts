import { FabricObject } from 'fabric';
import Base from './Base';
import type { HandlersOptions } from '../interface';

declare module 'fabric' {
  interface FabricObject {
    id?: string;
    name?: string;
    locked?: boolean;
    isCropping?: boolean;
  }
}

class LayerHandler extends Base {
  // 画布上的全部图层列表
  private layerList: FabricObject[] = [];
  // 画布上的有效图层列表，即不包含最底层workarea
  private effectiveLayerList: FabricObject[] = [];

  constructor(props: HandlersOptions) {
    super(props);
    this.getLayers();
  }

  getLayers() {
    this.layerList = this.canvas.getObjects();
    this.effectiveLayerList = this.layerList.filter(item => !['workarea'].includes(item.id!));
  }

  getAllLayers() {
    this.getLayers();
    return this.layerList;
  }

  getEffectiveLayers() {
    this.getLayers();
    return this.effectiveLayerList;
  }

  /**
   * 移动元素
   * @param direct 1向上移动 -1向下移动
   * @param obj 被移动的元素，不传入时默认画布中当前选择的元素
   * @returns
   */
  updateLayerOrderByDirect(direct: -1 | 1, obj?: FabricObject) {
    const currentObj = obj ?? this.canvas.getActiveObject();
    if (!currentObj) {
      return;
    }

    if (direct === -1) {
      this.canvas.sendObjectBackwards(currentObj);
    } else {
      this.canvas.bringObjectForward(currentObj);
    }
  }

  /**
   * 移动元素到指定图层
   * @param target 想要移动到的图层index
   * @param moveInEffectiveLayer 是否在有效图层中移动，默认为是
   * @param obj 被移动的元素，不传入时默认画布中当前选择的元素
   * @returns
   */
  updateLayerOrderByTargetIndex(target: number, moveInEffectiveLayer = true, obj?: { id: string }) {
    this.getLayers();
    const layerList = this.layerList;
    const currentObj = obj && obj.id ? this.editor.objectsHandler.findOneById(obj.id) : this.canvas.getActiveObject();
    if (!currentObj) {
      return false;
    }

    if (target < 0 || target > layerList.length - 1) {
      return false;
    }

    const currentLayerIndex = layerList.findIndex(e => e.id === currentObj.id);
    const delta = currentLayerIndex < target ? 1 : -1;
    let step = Math.abs(currentLayerIndex - target);
    while (step > 0) {
      this.updateLayerOrderByDirect(delta, currentObj);
      step -= 1;
    }

    // this.editor.historyHandler.save('update');
    this.editor.objectsHandler.updateContextObjects();

    return true;
  }

  /**
   * 获取元素所在的层级
   * @param object 元素
   * @returns 层级
   */
  getLayer(object?: FabricObject) {
    const currentObj = object || this.canvas.getActiveObject();
    if (!currentObj) {
      return 0;
    }

    const layers = this.getEffectiveLayers();
    const index = layers.findIndex(e => e.id === currentObj.id);
    if (index > -1) {
      return index + 1;
    }

    return layers.length;
  }

  /**
   * Moves an object or a selection up in stack of drawn objects (forward one layer).
   */
  bringForward = (id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      this.canvas.bringObjectForward(refObject);
      this.canvas.requestRenderAll();

      this.editor.historyHandler.save('bringForward');
    }
  };

  /**
   * Moves an object or a selection to the top of the stack of drawn objects.
   */
  bringToFront = (id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      this.canvas.bringObjectToFront(refObject);
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('bringToFront');
    }
  };
  /**
   * Moves an object or a selection down in stack of drawn objects (backward one layer).
   */
  sendBackwards = (id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      this.canvas.sendObjectBackwards(refObject);
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('sendBackwards');
    }
  };

  /**
   * Moves an object or a selection to the bottom of the stack of drawn objects.
   * 但保持在 workarea 之上
   */
  sendToBack = (id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      this.canvas.sendObjectToBack(refObject);
      // 确保 workarea 始终在最底层
      const workarea = this.editor.objectsHandler.findOneById('workarea');
      if (workarea) {
        this.canvas.sendObjectToBack(workarea);
      }
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('sendToBack');
    }
  };
}

export default LayerHandler;
