import { Rect } from 'fabric';
import Base from './Base';
import { ITemplate } from '../interface';

/**
 * 多页面处理器
 */
class SceneHandler extends Base {
  public importFromJSON = async (template: ITemplate) => {
    console.log('template ---> ', template);
    this.editor.objectsHandler.clear();

    // 这是一种最快的加载方式
    await this.canvas.loadFromJSON(template);

    // 重要：loadFromJSON 会重新创建所有对象，需要重新获取 workarea 引用
    const newWorkarea = this.canvas.getObjects().find(o => o.id === 'workarea') as Rect;
    if (newWorkarea) {
      this.editor.workareaHandler.workarea = newWorkarea;
    }

    // this.editor.zoomHandler.zoomToFit();
    this.editor.workareaHandler.auto();
    this.editor.objectsHandler.updateContextObjects();
    this.editor.historyHandler.save('load');

    return newWorkarea;
  };
}

export default SceneHandler;
