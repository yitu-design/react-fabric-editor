/**
 * 图层处理程序
 * 1. 获取工作画布
 * 2. 设置图层到最底部
 * 3. 获取画布上的有效图层，即除workarea之外的图层
 * 4. 获取元素所在的图层
 * 5. 移动元素
 */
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

  /**
   * 移动元素
   * @param direct 1向上移动 -1向下移动
   * @param obj 被移动的元素，不传入时默认画布中当前选择的元素
   * @returns
   */
  public updateLayerOrderByDirect(direct: -1 | 1, obj?: fabric.Object): void {
    const currentObj = obj ?? this.handlers.canvas.getActiveObject();
    if (!currentObj) {
      return;
    }

    if (direct === -1) {
      this.handlers.canvas.sendBackwards(currentObj);
    } else {
      this.handlers.canvas.bringForward(currentObj);
    }
  }

  /**
   * 移动元素到指定图层
   * @param target 想要移动到的图层index
   * @param moveInEffectiveLayer 是否在有效图层中移动，默认为是
   * @param obj 被移动的元素，不传入时默认画布中当前选择的元素
   * @returns
   */
  public updateLayerOrderByTargetIndex(target: number, moveInEffectiveLayer = true, obj?: fabric.Object): boolean {
    this.getLayers();
    const layerList = moveInEffectiveLayer ? this.effectiveLayerList : this.layerList;
    const currentObj = obj ?? this.handlers.canvas.getActiveObject();
    if (!currentObj) {
      return false;
    }

    if (target < 0 || target > layerList.length - 1) {
      return false;
    }

    const currentLayerIndex = layerList.findIndex((e) => e.id === currentObj.id);
    const delta = currentLayerIndex < target ? 1 : -1;
    let step = Math.abs(currentLayerIndex - target);
    while (step > 0) {
      this.updateLayerOrderByDirect(delta, currentObj);
      step -= 1;
    }

    return true;
  }
}

export default LayerHandlers;
