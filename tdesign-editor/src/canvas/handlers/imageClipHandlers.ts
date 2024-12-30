import Handlers from './handlers';
import { fabric } from 'fabric';

class ImageClipHandlers {
  constructor(private handlers: Handlers) {}

  create(url: string) {
    const { canvas } = this.handlers;
    const activeObject = canvas.getActiveObject();
    if (activeObject) {
      fabric.loadSVGFromURL(url, (objects) => {
        const item = fabric.util.groupSVGElements(objects, {
          shadow: '',
          name: 'svg元素',
        });
        console.log('item', item);
        item.left = -activeObject.width / 2;
        item.top = -activeObject.height / 2;
        item.scaleX = activeObject.width / item.width;
        item.scaleY = activeObject.height / item.height;
        activeObject.clipPath = item;
        activeObject.dirty = true;
        canvas.renderAll();
      });
    }
  }

  delete() {
    const { canvas } = this.handlers;
    const activeObject = canvas.getActiveObject();
    if (activeObject) {
      activeObject.dirty = true;
      delete activeObject.clipPath;
      canvas.renderAll();
    }
  }

  update() {}
}

export default ImageClipHandlers;
