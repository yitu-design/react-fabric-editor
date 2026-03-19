import Base from './Base';

import type { HandlersOptions } from '../interface';
import { throttle } from 'lodash-es';

type IPosition = 'left' | 'right' | 'top' | 'bottom';

class ResizeHandler extends Base {
  // 控制条
  barOpts = {
    bWidth: 30, // 宽
    bHeight: 6, // 高
    bPadding: 10, // 离画布边缘的距离
  };
  hasCreatedBar = false;
  constructor(options: HandlersOptions) {
    super(options);
    this.init();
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
  private init() {}

  // 初始化resize观察
  private initResizeObserve() {
    const resizeObserver = new ResizeObserver(
      throttle(() => {
        this.renderBars();
      }, 50)
    );
    resizeObserver.observe(this.canvas.wrapperEl);
  }

  // 事件句柄缓存
  private eventHandler: Record<string, (...args: any) => void> = {
    render: throttle(this.renderBars.bind(this), 50),
  };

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

  // 监听拖拽
  _watchDrag() {}

  // 监听画布渲染
  private addListeners() {
    this.canvas.on('after:render', this.eventHandler.render);
  }
}

export default ResizeHandler;
