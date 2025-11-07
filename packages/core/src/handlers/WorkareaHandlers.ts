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

  public initialize = () => {
    console.log(this.config);
    if (!this.editor.canvasContainer) {
      throw new Error('canvasContainer is missing, plz check!');
    }
    this._initWorkspace();
  };

  // 初始化工作区
  _initWorkspace() {
    const { width, height, background } = this.config.workareaConfig;
    const workarea = new Rect({
      fill: background,
      width,
      height,
      id: 'workarea',
      strokeWidth: 0,
      name: 'workarea',
    });
    workarea.set('selectable', false);
    workarea.set('hasControls', false);
    workarea.hoverCursor = 'default';
    this.canvas.add(workarea);
    this.canvas.renderAll();

    this.workarea = workarea;
    // if (this.canvas.clearHistory) {
    //   this.canvas.clearHistory();
    // }
    this.auto();
  }

  getWorkarea() {
    return this.canvas.getObjects().find(item => item.id === 'workarea');
  }

  auto() {}

  _getScale() {
    return util.findScaleToFit(
      {
        width: this.workarea?.width || 0,
        height: this.workarea?.height || 0,
      },
      {
        width: this.editor.canvasContainer.offsetWidth,
        height: this.editor.canvasContainer.offsetHeight,
      }
    );
  }

  get fitRatio() {
    const options = this.workarea || { width: 0, height: 0 };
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
