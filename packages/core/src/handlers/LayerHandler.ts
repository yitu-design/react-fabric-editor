import { FabricObject } from 'fabric';
import Base from './Base';
import { HandlersOptions } from '../interface';

declare module 'fabric' {
  interface FabricObject {
    id?: string;
    name?: string;
    locked?: boolean;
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

  public getAllLayers() {
    this.getLayers();
    return this.layerList;
  }

  public getEffectiveLayers() {
    this.getLayers();
    return this.effectiveLayerList;
  }

  /**
   * 获取元素所在的层级
   * @param object 元素
   * @returns 层级
   */
  public getLayer(object?: FabricObject) {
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
  public bringForward = (id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      this.canvas.bringObjectForward(refObject);
      this.canvas.requestRenderAll();
    }
  };

  /**
   * Moves an object or a selection to the top of the stack of drawn objects.
   */
  public bringToFront = (id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      this.canvas.bringObjectToFront(refObject);
      this.canvas.requestRenderAll();
    }
  };

  /**
   * Moves an object or a selection down in stack of drawn objects (backward one layer).
   */
  public sendBackwards = (id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      this.canvas.sendObjectBackwards(refObject);
      this.canvas.requestRenderAll();
    }
  };

  /**
   * Moves an object or a selection to the bottom of the stack of drawn objects.
   * 但保持在 workarea 之上
   */
  public sendToBack = (id?: string) => {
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
    }
  };
}

export default LayerHandler;
