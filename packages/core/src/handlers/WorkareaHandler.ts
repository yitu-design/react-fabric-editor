import Base from './Base';
import { HandlersOptions } from '../interface';
import { Rect, iMatrix, Point, Gradient, TFiller } from 'fabric';
import { throttle } from 'lodash-es';
import { ILayer } from '../interface';

/**
 * 工作区处理
 */
class WorkareaHandler extends Base {
  public workarea: Rect;
  public zoomRatio: number = 0.7;
  private resizeObserver!: ResizeObserver;

  constructor(props: HandlersOptions) {
    super(props);
    this.initialize();
  }

  public initialize = () => {
    if (!this.editor.canvasContainer) {
      throw new Error('canvasContainer is missing, plz check!');
    }
    // 初始化工作区
    this._initWorkspace();
    // 初始化监听
    this._initResizeObserve();
  };

  _initWorkspace() {
    const { width, height, background } = this.config.workareaConfig;
    const workarea = new Rect({
      fill: typeof background === 'string' ? background : (new Gradient(background) as TFiller),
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

  _initResizeObserve() {
    const resizeObserver = new ResizeObserver(
      throttle(entries => {
        // this.auto();
        for (const entry of entries) {
          if (entry.target === this.editor.canvasContainer) {
            const oldWidth = this.canvas.width;
            const oldHeight = this.canvas.height;
            const newWidth = entry.contentRect.width;
            const newHeight = entry.contentRect.height;
            // 设置新的画布大小
            this.canvas.setWidth(newWidth);
            this.canvas.setHeight(newHeight);
            // 计算画布大小改变的偏移量
            const deltaX = (newWidth - oldWidth) / 2;
            const deltaY = (newHeight - oldHeight) / 2;
            // 更新视窗变换以保持相对位置
            const viewportTransform = this.canvas.viewportTransform;
            viewportTransform[4] += deltaX;
            viewportTransform[5] += deltaY;
            this.canvas.setViewportTransform(viewportTransform);
            this.canvas.renderAll();
          }
        }
      }, 50)
    );
    this.resizeObserver = resizeObserver;
    this.resizeObserver.observe(this.editor.canvasContainer);
  }

  /**
   * 设置工作区大小
   * @param param0 { width: number; height: number; isClear?: boolean }
   */
  setSize({ width, height, isClear = false }: { width: number; height: number; isClear?: boolean }) {
    // 清除画布（保留 workarea）并重置背景色
    if (isClear) {
      const objects = this.canvas.getObjects().filter(obj => obj.id !== 'workarea');
      objects.forEach(obj => this.canvas.remove(obj));
      // 重置背景色为默认配置
      const { background } = this.config.workareaConfig;
      this.workarea.set('fill', typeof background === 'string' ? background : new Gradient(background));
    }

    // 设置新尺寸
    this.workarea.set({ width, height });
    this.workarea.setCoords();

    // 重新居中并适配
    this.auto();

    // 触发修改事件
    this.editor.emit('object:modified', { target: this.workarea, action: 'workarea:resize' });
  }

  /**
   * 实时的获取 workarea
   * @returns Rect
   */
  getWorkarea() {
    return this.canvas.getObjects().find(item => item.id === 'workarea');
  }

  auto() {
    this.setZoomAuto(this.fitRatio * this.zoomRatio);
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
      this.canvas.clipPath = cloned;
      this.canvas.requestRenderAll();
    });

    this.state.setZoomRatio(scale); // 通知UI
  }

  one() {
    this.setZoomAuto(1);
    this.canvas.requestRenderAll();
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

  destroy() {
    this.resizeObserver.unobserve(this.editor.canvasContainer);
  }

  setWorkareaBgColor(color: any) {
    // 看是不是渐变色
    if (typeof color === 'object') {
      this.workarea.set('fill', new Gradient(color));
    } else {
      this.workarea.set('fill', color);
    }

    this.canvas.requestRenderAll();
    // 通知刷新
    this.editor.emit('object:modified', { target: this.workarea, action: 'workarea:bg' });
  }

  get options(): Required<ILayer> {
    const options = this.workarea.toJSON();
    return options as Required<ILayer>;
  }

  // 这个就是等于 fitRatio
  // _getScale() {
  //   return util.findScaleToFit(this.getWorkarea()!, {
  //     width: this.editor.canvasContainer.offsetWidth,
  //     height: this.editor.canvasContainer.offsetHeight,
  //   });
  // }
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

export default WorkareaHandler;
