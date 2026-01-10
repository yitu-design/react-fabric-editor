import { FabricObject } from 'fabric';
import Base from './Base';
import { HandlersOptions } from '../interface';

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

  // 获取元素所在的层级
  public getLayerIndex = (object?: FabricObject) => {
    const currentObj = object || this.canvas.getActiveObject();
    if (!currentObj) {
      return;
    }
    const layers = this.getEffectiveLayers();
    const index = layers.findIndex(item => item.id === currentObj.id);
    if (index > -1) {
      return index + 1;
    }

    return layers.length; // 为什么还需要这个，因为会有空的情况（只剩workarea的时候 index 会是空）
  };
}

export default LayerHandler;
