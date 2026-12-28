import Base, { type HandlersOptions } from './Base';
import { Rect, iMatrix, Gradient, TFiller } from 'fabric';
import { throttle } from 'lodash-es';

/**
 * 工作区处理
 */
class WorkareaHandler extends Base {
  public workarea: Rect;
  public zoomRatio: number = 0.6;
  private resizeObserver!: ResizeObserver;

  constructor(
    props: HandlersOptions,
    private readonly initial: { width: number; height: number; background: string | Record<string, unknown> }
  ) {
    super(props);
    this.init();
  }

  init = () => {
    if (!this.editor.canvasContainer) {
      throw new Error('canvasContainer is missing, plz check!');
    }
    // 初始化工作区
    this._initWorkspace();
    // 初始化监听
    this._initResizeObserve();
  };

  _initWorkspace() {
    const { width, height, background } = this.initial;
    const workarea = new Rect({
      fill: typeof background === 'string' ? background : (new Gradient(background) as TFiller),
      width,
      height,
      left: 0,
      top: 0,
      originX: 'left',
      originY: 'top',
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
            this.canvas.setDimensions({ width: newWidth, height: newHeight });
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

  auto() {
    this.setZoomAuto(this.fitRatio * this.zoomRatio);
  }

  /**
   * 将 workarea 的 left/top 归一化到 (0, 0)，同时补偿其他对象的坐标。
   * onDragging 拖拽调整画布时会修改 workarea 的 left/top（如 top=-466），
   * 导致 setCenterFromObject 计算出错。调用此方法归零后，所有坐标回到正常状态。
   */
  normalizeWorkarea() {
    if (!this.workarea) return;
    const offsetX = this.workarea.left || 0;
    const offsetY = this.workarea.top || 0;

    // 如果已经在原点，不需要处理
    if (offsetX === 0 && offsetY === 0) return;

    // 将其他对象的坐标减去 workarea 的偏移量（保持相对位置不变）
    const objects = this.canvas.getObjects();
    objects.forEach(obj => {
      if (obj.id === 'workarea') return;
      obj.set({
        left: (obj.left || 0) - offsetX,
        top: (obj.top || 0) - offsetY,
      });
      obj.setCoords();
    });

    // workarea 归零
    this.workarea.set({ left: 0, top: 0 });
    this.workarea.setCoords();
  }

  setZoomAuto(scale: number) {
    // 先归一化 workarea 坐标，确保 setCenterFromObject 计算正确
    this.normalizeWorkarea();

    const { canvasContainer } = this.editor;
    const width = canvasContainer.offsetWidth;
    const height = canvasContainer.offsetHeight;
    this.canvas.setDimensions({ width, height });
    const center = this.canvas.getCenterPoint();
    this.canvas.setViewportTransform(iMatrix);
    this.canvas.zoomToPoint(center, scale);
    if (!this.workarea) return;
    this.setCenterFromObject(this.workarea);

    // 超出画布不展示
    this.workarea.clone([]).then((cloned: Rect) => {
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

  destroy() {
    this.resizeObserver.unobserve(this.editor.canvasContainer);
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

export default WorkareaHandler;
