import Base from './Base';
import { HandlersOptions } from '../interface';
import { Rect, util, iMatrix, Point } from 'fabric';

/**
 * 工作区处理
 */
class WorkareaHandlers extends Base {
  public workarea: Rect;
  public zoomRatio: number = 0.8;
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

  auto() {
    // const scale = this._getScale();
    this.setZoomAuto(this.fitRatio * this.zoomRatio);
    // console.log('scale ---> ', scale);
    // console.log('fitRatio ---> ', this.fitRatio);
  }

  setZoomAuto(scale: number) {
    const { canvasContainer } = this.editor;
    const width = canvasContainer.offsetWidth;
    const height = canvasContainer.offsetHeight;
    this.canvas.setWidth(width);
    this.canvas.setHeight(height);
    const center = this.canvas.getCenter();
    this.canvas.setViewportTransform(iMatrix);
    this.canvas.zoomToPoint(new Point(center.left, center.top), scale);
    if (!this.workarea) return;
    this.setCenterFromObject(this.workarea);

    // 超出画布不展示
    this.workarea.clone([]).then((cloned: Rect) => {
      console.log('cloned ---> ', cloned);
      this.canvas.clipPath = cloned;
      this.canvas.requestRenderAll();
    });
  }

  setCenterFromObject(obj: Rect) {
    const { canvas } = this;
    const objCenter = obj.getCenterPoint();
    const viewportTransform = canvas.viewportTransform;
    if (canvas.width === undefined || canvas.height === undefined || !viewportTransform) return;
    viewportTransform[4] = canvas.width / 2 - objCenter.x * viewportTransform[0];
    viewportTransform[5] = canvas.height / 2 - objCenter.y * viewportTransform[3];
    canvas.setViewportTransform(viewportTransform);
    canvas.renderAll();
  }

  _getScale() {
    return util.findScaleToFit(this.getWorkarea()!, {
      width: this.editor.canvasContainer.offsetWidth,
      height: this.editor.canvasContainer.offsetHeight,
    });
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
