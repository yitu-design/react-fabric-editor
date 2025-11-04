import BaseHandlers from './BaseHandlers';
import { HandlersOptions } from '../interface';
import { Rect } from 'fabric';

/**
 * 工作区处理
 */
class WorkareaHandlers extends BaseHandlers {
  public workarea: Rect;
  constructor(props: HandlersOptions) {
    super(props);
    this.initialize();
  }

  public initialize = () => {
    const workarea = new Rect({
      fill: 'rgba(255,255,255,1)',
      width: 1300,
      height: 750,
      id: 'workarea',
      strokeWidth: 0,
      name: 'workarea',
    });
    workarea.set('selectable', false);
    workarea.set('hasControls', false);
    workarea.hoverCursor = 'default';
    this.canvas.add(workarea);
    this.canvas.centerObject(workarea);
    this.workarea = workarea;

    setTimeout(() => {
      this.editor.zoomHandlers.zoomToFit();
      // this.editor.history.initialize()
    }, 50);
  };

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
