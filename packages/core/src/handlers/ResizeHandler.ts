import Base from './Base';

import type { HandlersOptions } from '../interface';
import { throttle } from 'lodash-es';

type IPosition = 'left' | 'right' | 'top' | 'bottom';

class ResizeHandler extends Base {
  // 最小画布尺寸
  minSize = { width: 1, height: 1 };
  // 最大画布尺寸
  maxSize = { width: 8000, height: 8000 };
  // 控制条
  barOpts = {
    bWidth: 30, // 宽
    bHeight: 6, // 高
    bPadding: 10, // 离画布边缘的距离
  };
  hasCreatedBar = false;
  isDragging = false;
  hasShownMaxTip = false;
  dragEl: HTMLElement | null = null;
  startPoints = { x: 0, y: 0 };
  barOffset = { x: 0, y: 0 };
  wsOffset: Record<'left' | 'top' | 'width' | 'height', number> = {
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  };

  constructor(options: HandlersOptions) {
    super(options);
    // this.init();
    this.initResizeObserve();
    this.addListeners();
    this.initStyle();
  }

  // 初始化样式
  private initStyle() {
    const style = document.createElement('style');
    style.textContent = `
      .resize-bar {
        border-radius: 3px;
        background-color: rgba(160, 160, 160, 0.6);
        position: absolute;
        touch-action: none;
      }
      .resize-bar:hover {
        background-color: #328cff;
      }
      .resize-bar.horizontal {
        width: 6px;
        height: 30px;
      }
      .resize-bar.vertical {
        width: 30px;
        height: 6px;
      }
      .resize-bar.active {
        background-color: #328cff;
      }
      #resize-left-bar,
      #resize-right-bar {
        cursor: ew-resize;
      }
      #resize-top-bar,
      #resize-bottom-bar {
        cursor: ns-resize;
      }
    `;
    document.head.appendChild(style);
  }

  // 初始化画布DOM
  //   private init() {}

  // 初始化resize观察
  private initResizeObserve() {
    const resizeObserver = new ResizeObserver(
      throttle(() => {
        this.renderBars();
      }, 50)
    );
    resizeObserver.observe(this.canvas.wrapperEl);
  }

  // 从 MouseEvent 或 TouchEvent 中提取 clientX/clientY
  private _getPointerFromEvent(e: MouseEvent | TouchEvent): { clientX: number; clientY: number } {
    if ('touches' in e && e.touches.length > 0) {
      return { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
    }
    return { clientX: (e as MouseEvent).clientX, clientY: (e as MouseEvent).clientY };
  }

  // 拖拽更新控制条及画布
  onDragging(e: MouseEvent | TouchEvent) {
    if (this.isDragging && this.dragEl) {
      const workspace = this.editor.workareaHandler?.workarea;
      const viewportTransform = this.canvas.viewportTransform;
      const [scaleX, , , scaleY] = viewportTransform || [];
      const { clientX, clientY } = this._getPointerFromEvent(e);
      const deltaX = clientX - this.startPoints.x;
      const deltaY = clientY - this.startPoints.y;
      const deltaViewX = deltaX / scaleX;
      const deltaViewY = deltaY / scaleY;
      const type = this.dragEl.id.split('-')[1];
      let tempLength = 0;
      let isAtMax = false;
      switch (type) {
        case 'left':
          tempLength = Math.round(this.wsOffset.width - deltaViewX * 2);
          isAtMax = tempLength >= this.maxSize.width;
          tempLength = Math.max(this.minSize.width, Math.min(tempLength, this.maxSize.width));
          if (!isAtMax) {
            this.dragEl.style.left = `${this.barOffset.x + deltaX}px`;
          }
          workspace.set('left', this.wsOffset.left + (this.wsOffset.width - tempLength) / 2);
          workspace.set('width', tempLength);
          break;
        case 'right':
          tempLength = Math.round(this.wsOffset.width + deltaViewX * 2);
          isAtMax = tempLength >= this.maxSize.width;
          tempLength = Math.max(this.minSize.width, Math.min(tempLength, this.maxSize.width));
          if (!isAtMax) {
            this.dragEl.style.left = `${this.barOffset.x + deltaX}px`;
          }
          workspace.set('width', tempLength);
          break;
        case 'top':
          tempLength = Math.round(this.wsOffset.height - deltaViewY * 2);
          isAtMax = tempLength >= this.maxSize.height;
          tempLength = Math.max(this.minSize.height, Math.min(tempLength, this.maxSize.height));
          if (!isAtMax) {
            this.dragEl.style.top = `${this.barOffset.y + deltaY}px`;
          }
          workspace.set('top', this.wsOffset.top + (this.wsOffset.height - tempLength) / 2);
          workspace.set('height', tempLength);
          break;
        case 'bottom':
          tempLength = Math.round(this.wsOffset.height + deltaViewY * 2);
          isAtMax = tempLength >= this.maxSize.height;
          tempLength = Math.max(this.minSize.height, Math.min(tempLength, this.maxSize.height));
          if (!isAtMax) {
            this.dragEl.style.top = `${this.barOffset.y + deltaY}px`;
          }
          workspace.set('height', tempLength);
          break;
        default:
          break;
      }

      // 达到最大尺寸时提示（只提示一次，避免拖拽过程中反复弹出）
      if (isAtMax && !this.hasShownMaxTip) {
        this.hasShownMaxTip = true;
        this.editor.emit('workarea:max-size', {
          maxWidth: this.maxSize.width,
          maxHeight: this.maxSize.height,
        });
        console.warn(`画布尺寸已达到最大限制 ${this.maxSize.width} × ${this.maxSize.height}`);
      } else if (!isAtMax) {
        this.hasShownMaxTip = false;
      }
      // 这里如果不设置局中的话，控制器位置会有问题，但是设置的话，画布放大后，再去控制尺寸控制器，会有一个跳动
      this.editor.workareaHandler.setCenterFromObject(workspace);
      workspace.clone([]).then(cloned => {
        this.canvas.clipPath = cloned;
        this.canvas.requestRenderAll();
      });
      if (['left', 'right'].includes(type)) {
        this.canvas.defaultCursor = 'ew-resize';
      } else {
        this.canvas.defaultCursor = 'ns-resize';
      }
      this.editor.emit('workarea:changed', { target: workspace, action: 'workarea:resize' });
    }
  }

  // 渲染控制条具体位置
  renderBars() {
    const viewportTransform = this.canvas.viewportTransform;
    const [scaleX, , , scaleY, offsetX, offsetY] = viewportTransform || [];
    const workspace = this.editor.workareaHandler?.workarea;
    const wsWidth = workspace.width * scaleX;
    const wsHeight = workspace.height * scaleY;
    const wsLeft = workspace.left * scaleX;
    const wsTop = workspace.top * scaleY;
    const { bWidth, bHeight, bPadding } = this.barOpts;
    if (!viewportTransform) return;
    // 左控制条
    const leftBar = this._getBarFromType('left');
    leftBar.style.left = `${offsetX + wsLeft - bHeight - bPadding}px`;
    leftBar.style.top = `${offsetY + wsTop + wsHeight / 2 - bWidth / 2}px`;
    // 右控制条
    const rightBar = this._getBarFromType('right');
    rightBar.style.left = `${offsetX + wsLeft + wsWidth + bPadding}px`;
    rightBar.style.top = `${offsetY + wsTop + wsHeight / 2 - bWidth / 2}px`;
    // 上控制条
    const topBar = this._getBarFromType('top');
    topBar.style.left = `${offsetX + wsLeft + wsWidth / 2 - bWidth / 2}px`;
    topBar.style.top = `${offsetY + wsTop - bHeight - bPadding}px`;
    // 下控制条
    const bottomBar = this._getBarFromType('bottom');
    bottomBar.style.left = `${offsetX + wsLeft + wsWidth / 2 - bWidth / 2}px`;
    bottomBar.style.top = `${offsetY + wsTop + wsHeight + bPadding}px`;
    // 监听
    if (!this.hasCreatedBar) {
      this.hasCreatedBar = true;
      this._watchDrag();
    }
  }

  // 获取或创建控制条
  _getBarFromType(type: IPosition) {
    let bar = document.querySelector(`#resize-${type}-bar`) as HTMLElement;
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = `resize-${type}-bar`;
    bar.className = 'resize-bar';
    if (['left', 'right'].includes(type)) {
      bar.classList.add('horizontal');
    } else {
      bar.classList.add('vertical');
    }
    this.canvas.wrapperEl.appendChild(bar);
    return bar;
  }

  // 监听拖拽相关事件
  _watchDrag() {
    const barList = Array.from(document.getElementsByClassName('resize-bar')) as HTMLElement[];

    const handleDragStart = (bar: HTMLElement, e: MouseEvent | TouchEvent) => {
      e.preventDefault(); // 阻止触屏滚动
      this.isDragging = true;
      this.dragEl = bar;
      this.dragEl.classList.add('active');
      const { clientX, clientY } = this._getPointerFromEvent(e);
      this.startPoints = { x: clientX, y: clientY };
      this.barOffset = { x: bar.offsetLeft, y: bar.offsetTop };
      const workspace = this.editor.workareaHandler?.workarea;
      const { width, height, left, top } = workspace;
      this.wsOffset = { width, height, left, top };
    };

    const handleDragEnd = () => {
      if (this.isDragging && this.dragEl) {
        this.isDragging = false;
        this.hasShownMaxTip = false;
        this.dragEl.classList.remove('active');
        this.dragEl = null;
        this.canvas.defaultCursor = 'default';

        this.editor.workareaHandler.auto(); // 适配画布
        this.editor.historyHandler.save('update'); // 保存一个记录
      }
    };

    barList.forEach(bar => {
      bar.addEventListener('mousedown', (e: MouseEvent) => handleDragStart(bar, e));
      bar.addEventListener('touchstart', (e: TouchEvent) => handleDragStart(bar, e), { passive: false });
    });

    // mouse 事件
    document.addEventListener('mousemove', this.eventHandler.onDragging);
    document.addEventListener('mouseup', handleDragEnd);

    // touch 事件
    document.addEventListener('touchmove', this.eventHandler.onDragging, { passive: false });
    document.addEventListener('touchend', handleDragEnd);
    document.addEventListener('touchcancel', handleDragEnd);
  }

  // 事件句柄缓存
  private eventHandler: Record<string, (...args: any) => void> = {
    render: throttle(this.renderBars.bind(this), 50),
    onDragging: throttle(this.onDragging.bind(this), 30),
  };

  // 监听画布渲染
  private addListeners() {
    this.canvas.on('after:render', this.eventHandler.render);
  }

  destroy() {
    console.log('pluginDestroy');
  }
}

export default ResizeHandler;
