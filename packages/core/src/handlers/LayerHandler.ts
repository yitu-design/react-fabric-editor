import { FabricObject } from 'fabric';
import Base from './Base';
import { HandlersOptions } from '../interface';

// 不知道为什么 typings/fabric-extend.d.ts 里没有定义 FabricObject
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

  // 获取元素所在的层级 暂时没用到
  // public getLayerIndex = (id: string) => {
  //   const objects = this.canvas.getObjects();
  //   return objects.findIndex(item => item.id === id);
  // };

  /**
   * Moves an object or a selection up in stack of drawn objects (forward one layer).
   */
  public bringForward = (id?: string) => {
    console.log('bringForward', id);
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      console.log('bringForward 往上', refObject);
      this.canvas.bringObjectForward(refObject);
      this.canvas.renderAll();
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
   */
  public sendToBack = (id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      this.canvas.sendObjectToBack(refObject);
      this.canvas.requestRenderAll();
    }
  };
}

export default LayerHandler;
