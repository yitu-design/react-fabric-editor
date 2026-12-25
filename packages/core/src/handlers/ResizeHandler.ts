import Base from './Base';

import type { HandlersOptions } from '../common';
import { throttle, type DebouncedFunc } from 'lodash-es';

type IPosition = 'left' | 'right' | 'top' | 'bottom';

const STYLE_ID = 'ydesign-resize-bar-style';

class ResizeHandler extends Base {
  // 最小画布尺寸（对齐 Canva 自定义尺寸下限，过小则手柄/排版几乎不可用）
  minSize = { width: 40, height: 40 };
  /**
   * 编辑拖拽的硬上限（防止 UI 拖到无法交互）。
   * 默认 32000；只管编辑，不管导出。
   */
  maxSize = { width: 32000, height: 32000 };
  /**
   * 超过此尺寸时 store 置 isOverExportThreshold，用于 UI 推荐服务端渲染。
   * 默认 8000（与 DEFAULT_EXPORT_MAX_SIDE 对齐）。
   */
  exportWarnSize = { width: 8000, height: 8000 };
  // 控制条
  barOpts = {
    bWidth: 30, // 宽
    bHeight: 6, // 高
    bPadding: 10, // 离画布边缘的距离
  };
  hasCreatedBar = false;
  isDragging = false;
  hasShownMaxTip = false;
  private destroyed = false;
  private resizeObserver: ResizeObserver | null = null;
  // 消除笔模式下隐藏控制条
  isInpainting = false;
  /** 本实例的控制条。同页可能有多个编辑器，不能按全局 id 或 class 查找 */
  private bars: Partial<Record<IPosition, HTMLElement>> = {};
  private stopWatchDrag?: () => void;
  dragEl: HTMLElement | null = null;
  startPoints = { x: 0, y: 0 };
  barOffset = { x: 0, y: 0 };
  // 缓存每个控制条当前的 translate 值，避免频繁读取 DOM
  barTranslates: Record<string, { x: number; y: number }> = {};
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

  // 样式由同页全部实例共用，只插入一次
  private initStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .resize-bar {
        border-radius: 3px;
        background-color: rgba(160, 160, 160, 0.6);
        position: absolute;
        left: 0;
        top: 0;
        touch-action: none;
        will-change: transform;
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
      .resize-bar.horizontal {
        cursor: ew-resize;
      }
      .resize-bar.vertical {
        cursor: ns-resize;
      }
    `;
    document.head.appendChild(style);
  }

  // 初始化画布DOM
  //   private init() {}

  // 初始化resize观察
  private initResizeObserve() {
    const wrapperEl = this.canvas.wrapperEl;
    if (!wrapperEl) return;

    this.resizeObserver = new ResizeObserver(
      throttle(() => {
        this.renderBars();
      }, 50)
    );
    this.resizeObserver.observe(wrapperEl);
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
      const type = this.dragEl.dataset.position as IPosition;
      let tempLength = 0;
      let isAtMax = false;
      switch (type) {
        case 'left':
          tempLength = Math.round(this.wsOffset.width - deltaViewX * 2);
          isAtMax = tempLength >= this.maxSize.width;
          tempLength = Math.max(this.minSize.width, Math.min(tempLength, this.maxSize.width));
          if (!isAtMax) {
            this._setBarTransform(this.dragEl, this.barOffset.x + deltaX, this.barOffset.y);
          }
          workspace.set('left', this.wsOffset.left + (this.wsOffset.width - tempLength) / 2);
          workspace.set('width', tempLength);
          break;
        case 'right':
          tempLength = Math.round(this.wsOffset.width + deltaViewX * 2);
          isAtMax = tempLength >= this.maxSize.width;
          tempLength = Math.max(this.minSize.width, Math.min(tempLength, this.maxSize.width));
          if (!isAtMax) {
            this._setBarTransform(this.dragEl, this.barOffset.x + deltaX, this.barOffset.y);
          }
          workspace.set('width', tempLength);
          break;
        case 'top':
          tempLength = Math.round(this.wsOffset.height - deltaViewY * 2);
          isAtMax = tempLength >= this.maxSize.height;
          tempLength = Math.max(this.minSize.height, Math.min(tempLength, this.maxSize.height));
          if (!isAtMax) {
            this._setBarTransform(this.dragEl, this.barOffset.x, this.barOffset.y + deltaY);
          }
          workspace.set('top', this.wsOffset.top + (this.wsOffset.height - tempLength) / 2);
          workspace.set('height', tempLength);
          break;
        case 'bottom':
          tempLength = Math.round(this.wsOffset.height + deltaViewY * 2);
          isAtMax = tempLength >= this.maxSize.height;
          tempLength = Math.max(this.minSize.height, Math.min(tempLength, this.maxSize.height));
          if (!isAtMax) {
            this._setBarTransform(this.dragEl, this.barOffset.x, this.barOffset.y + deltaY);
          }
          workspace.set('height', tempLength);
          break;
        default:
          break;
      }

      // 达到硬上限时提示（只提示一次，避免拖拽过程中反复弹出）
      if (isAtMax && !this.hasShownMaxTip) {
        this.hasShownMaxTip = true;
        // workarea:max-size 保持向后兼容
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

  // 设置控制条的 transform 位置（使用 translate3d 触发 GPU 加速）
  private _setBarTransform(bar: HTMLElement, x: number, y: number) {
    this.barTranslates[bar.dataset.position!] = { x, y };
    bar.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  // 渲染控制条具体位置
  renderBars() {
    if (this.destroyed) return;
    // 消除笔模式下不渲染（避免 after:render 回调再把已隐藏的控制条位置变化）
    if (this.isInpainting) return;
    if (!this.canvas.wrapperEl) return;

    const viewportTransform = this.canvas.viewportTransform;
    if (!viewportTransform) return;

    const workspace = this.editor.workareaHandler?.workarea;
    if (!workspace) return;

    const [scaleX, , , scaleY, offsetX, offsetY] = viewportTransform;
    const wsWidth = workspace.width * scaleX;
    const wsHeight = workspace.height * scaleY;
    const wsLeft = workspace.left * scaleX;
    const wsTop = workspace.top * scaleY;
    const { bWidth, bHeight, bPadding } = this.barOpts;
    // 左控制条
    const leftBar = this._getBarFromType('left');
    if (!leftBar) return;
    this._setBarTransform(leftBar, offsetX + wsLeft - bHeight - bPadding, offsetY + wsTop + wsHeight / 2 - bWidth / 2);
    // 右控制条
    const rightBar = this._getBarFromType('right');
    if (!rightBar) return;
    this._setBarTransform(rightBar, offsetX + wsLeft + wsWidth + bPadding, offsetY + wsTop + wsHeight / 2 - bWidth / 2);
    // 上控制条
    const topBar = this._getBarFromType('top');
    if (!topBar) return;
    this._setBarTransform(topBar, offsetX + wsLeft + wsWidth / 2 - bWidth / 2, offsetY + wsTop - bHeight - bPadding);
    // 下控制条
    const bottomBar = this._getBarFromType('bottom');
    if (!bottomBar) return;
    this._setBarTransform(bottomBar, offsetX + wsLeft + wsWidth / 2 - bWidth / 2, offsetY + wsTop + wsHeight + bPadding);
    // 监听
    if (!this.hasCreatedBar) {
      this.hasCreatedBar = true;
      this._watchDrag();
    }
  }

  // 获取或创建控制条
  _getBarFromType(type: IPosition): HTMLElement | null {
    const existing = this.bars[type];
    if (existing) return existing;

    const wrapperEl = this.canvas.wrapperEl;
    if (!wrapperEl) return null;

    const bar = document.createElement('div');
    bar.dataset.position = type;
    bar.className = `resize-bar resize-bar-${type}`;
    if (['left', 'right'].includes(type)) {
      bar.classList.add('horizontal');
    } else {
      bar.classList.add('vertical');
    }
    wrapperEl.appendChild(bar);
    this.bars[type] = bar;
    return bar;
  }

  // 监听拖拽相关事件
  _watchDrag() {
    const barList = Object.values(this.bars);

    const handleDragStart = (bar: HTMLElement, e: MouseEvent | TouchEvent) => {
      e.preventDefault(); // 阻止触屏滚动
      this.isDragging = true;
      this.dragEl = bar;
      this.dragEl.classList.add('active');
      const { clientX, clientY } = this._getPointerFromEvent(e);
      this.startPoints = { x: clientX, y: clientY };
      // 从缓存中读取当前 translate 值
      const translate = this.barTranslates[bar.dataset.position!] || { x: 0, y: 0 };
      this.barOffset = { x: translate.x, y: translate.y };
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

        this.editor.workareaHandler?.auto(); // 适配画布
        this.editor.historyHandler?.save('update'); // 保存一个记录
        const workarea = this.editor.workareaHandler?.workarea;
        if (workarea) {
          this.editor.emit('workarea:changed', { target: workarea, action: 'workarea:resize' });
        }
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

    this.stopWatchDrag = () => {
      document.removeEventListener('mousemove', this.eventHandler.onDragging);
      document.removeEventListener('mouseup', handleDragEnd);
      document.removeEventListener('touchmove', this.eventHandler.onDragging);
      document.removeEventListener('touchend', handleDragEnd);
      document.removeEventListener('touchcancel', handleDragEnd);
    };
  }

  // 事件句柄缓存
  private eventHandler: {
    render: DebouncedFunc<() => void>;
    onDragging: DebouncedFunc<(e: MouseEvent | TouchEvent) => void>;
  } = {
    render: throttle(this.renderBars.bind(this), 50),
    onDragging: throttle(this.onDragging.bind(this), 30),
  };

  // 监听画布渲染
  private addListeners() {
    this.canvas.on('after:render', this.eventHandler.render);
    // 消除笔模式开关时，隐藏 / 显示控制条
    this.editor.on('inpaint:activate', this._onInpaintActivate);
    this.editor.on('inpaint:deactivate', this._onInpaintDeactivate);
  }

  private _onInpaintActivate = () => {
    this.isInpainting = true;
    this._setBarsVisible(false);
  };

  private _onInpaintDeactivate = () => {
    this.isInpainting = false;
    this._setBarsVisible(true);
    // 恢复后立即按最新画布尺寸重新摆位
    this.renderBars();
  };

  // 统一控制 4 个控制条的显示 / 隐藏
  private _setBarsVisible(visible: boolean) {
    for (const bar of Object.values(this.bars)) bar.style.display = visible ? '' : 'none';
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.canvas.off('after:render', this.eventHandler.render);
    this.editor.off('inpaint:activate', this._onInpaintActivate);
    this.editor.off('inpaint:deactivate', this._onInpaintDeactivate);

    this.eventHandler.render.cancel();
    this.eventHandler.onDragging.cancel();

    this.stopWatchDrag?.();
    this.isDragging = false;
    this.dragEl = null;

    // 清理控制条，避免热插拔或 StrictMode 重复残留
    for (const bar of Object.values(this.bars)) bar.remove();
    this.bars = {};
    this.hasCreatedBar = false;
  }
}

export default ResizeHandler;
