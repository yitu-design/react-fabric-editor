import { Rect } from 'fabric';
import Base from './Base';
import { ITemplate } from '../interface';

/**
 * 多页面处理器
 */
class SceneHandler extends Base {
  async importFromJSON(template: ITemplate) {
    this.editor.objectsHandler.clear();

    // 记录当前画布尺寸（loadFromJSON 会覆盖 canvas 的 width/height）
    const { canvasContainer } = this.editor;
    const canvasWidth = canvasContainer.offsetWidth;
    const canvasHeight = canvasContainer.offsetHeight;

    // 这是一种最快的加载方式
    await this.canvas.loadFromJSON(template);

    // 恢复正确的画布尺寸（setWidth/setHeight 已弃用，使用 setDimensions）
    this.canvas.setDimensions({ width: canvasWidth, height: canvasHeight });

    // 重要：loadFromJSON 会重新创建所有对象，需要重新获取 workarea 引用
    const newWorkarea = this.canvas.getObjects().find(o => o.id === 'workarea') as Rect;
    if (newWorkarea) {
      this.editor.workareaHandler.workarea = newWorkarea;
    }

    this.editor.workareaHandler.auto(); // 适配屏幕
    this.editor.historyHandler.initialize(); // 初始化历史记录
    this.editor.objectsHandler.updateContextObjects(); // 更新objects数据

    return newWorkarea;
  }
}

export default SceneHandler;
