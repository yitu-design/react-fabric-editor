import Handlers from './handlers';
import { fabric } from 'fabric';

class LayerHandlers {
  private layerList: fabric.Object[] = [];
  private effectiveLayerList: fabric.Object[] = [];
  constructor(private handlers: Handlers) {
    this.getLayers();
  }

  // 获取工作画布
  _getWorkspace() {
    return this.handlers.canvas.getObjects().find((item) => item.id === 'workarea');
  }

  // 设置图层到最底部
  _workspaceSendToBack() {
    const workspace = this._getWorkspace();
    workspace && workspace.sendToBack();
  }

  private getLayers() {
    this.layerList = this.handlers.canvas.getObjects();
    this.effectiveLayerList = this.layerList.filter((item) => !['workarea'].includes(item.id));
  }

  // 获取画布上的有效图层，即除workarea之外的图层
  public getEffectiveLayers(): fabric.Object[] {
    this.getLayers();

    return this.effectiveLayerList;
  }

  // 获取元素所在的图层
  public getLayer(object?: fabric.Object) {
    const activeObject = object || this.handlers.canvas.getActiveObject();
    if (activeObject) {
      const layers = this.getEffectiveLayers();
      const index = layers.findIndex((item) => item.id === activeObject.id);
      if (index > -1) {
        return index + 1;
      }
      return layers.length;
    }
  }
}

export default LayerHandlers;
