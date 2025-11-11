import Base from './Base';
import { HandlersOptions } from '../interface';
import { TEvent, Point } from 'fabric';
import shortcutManager from '../utils/shourcutsManager';

class EventHandlers extends Base {
  constructor(props: HandlersOptions) {
    super(props);
    this.initialize();
  }

  private initialize() {
    this.canvas.wrapperEl.tabIndex = 1;
    this.canvas.wrapperEl.style.outline = 'none';

    this.canvas.on({
      'mouse:wheel': this.onMouseWheel,
    });
  }

  public destroy() {
    this.canvas.off({
      'mouse:wheel': this.onMouseWheel,
    });
  }

  public onMouseWheel(opt: TEvent<WheelEvent>) {
    const event = opt.e;

    // 按住了 ctrl 键，进行缩放
    if (shortcutManager.isCtrlKey(event)) {
      console.log('ctrl key');
      this.handleZoom(event);
    }
  }
  private handleZoom(event: WheelEvent) {
    const delta = event.deltaY;
    let zoomRatio = this.canvas.getZoom();
    if (delta > 0) {
      zoomRatio -= 0.02;
    } else {
      zoomRatio += 0.02;
    }
    // this.editor.zoomHandlers.zoomToRatio
    // this.editor.zoomHandlers.zoomToRatio(new Point(this.canvas.getWidth() / 2, this.canvas.getHeight() / 2), zoomRatio);
    // event.preventDefault();
    // event.stopPropagation();
  }
}

export default EventHandlers;
