import { Rect } from 'fabric';
import Base from './Base';
import { ITemplate } from '../interface';

/**
 * 多页面处理器
 */
class SceneHandler extends Base {
  public importFromJSON = async (template: ITemplate) => {
    console.log('template ---> ', template);
    // 先取出里面的workarea, 然后设置workarea的大小
    const { clipPath } = template;
    let workarea: Rect | null = null;
    if (clipPath) {
      workarea = new Rect(clipPath);
      workarea.set('selectable', false); // 不可选
      workarea.set('hasControls', false); // 取消控制器
      workarea.hoverCursor = 'default';
      this.editor.workareaHandler.workarea = workarea;
    }

    // 这是一种最快的加载方式
    await this.canvas.loadFromJSON(template);
    // this.editor.zoomHandler.zoomToFit();
    this.editor.objectsHandler.updateContextObjects();
    this.editor.historyHandler.save('load');

    return workarea;
  };
}

export default SceneHandler;
