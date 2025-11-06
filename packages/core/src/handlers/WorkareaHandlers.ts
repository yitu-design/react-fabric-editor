import Base from './Base';
import { HandlersOptions } from '../interface';
import { Rect, Textbox, util } from 'fabric';

/**
 * 工作区处理
 */
class WorkareaHandlers extends Base {
  public workarea: Rect;
  constructor(props: HandlersOptions) {
    super(props);
    this.initialize();
  }

  public initialize = () => {};

  get fitRatio() {
    const options = this.workarea;
    const canvasWidth = this.canvas.getWidth();
    const canvasHeight = this.canvas.getHeight();
    let scaleX = canvasWidth / options.width;
    let scaleY = canvasHeight / options.height;
    if (options.height >= options.width) {
      scaleX = scaleY;
      if (canvasWidth < options.width * scaleX) {
        scaleX = scaleX * (canvasWidth / (options.width * scaleX));
      }
    } else {
      if (canvasHeight < options.height * scaleX) {
        scaleX = scaleX * (canvasHeight / (options.height * scaleX));
      }
    }
    return scaleX;
  }
}

export default WorkareaHandlers;
