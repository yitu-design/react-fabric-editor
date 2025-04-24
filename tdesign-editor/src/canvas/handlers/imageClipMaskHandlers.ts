/**
 * 图片裁剪处理程序
 * 1. 创建裁剪路径
 * 2. 删除裁剪路径
 * 3. 更新裁剪路径
 */
import Handlers from './handlers';
import { fabric } from 'fabric';

class ImageClipMaskHandlers {
  constructor(private handlers: Handlers) {}

  create(url: string) {
    const { canvas } = this.handlers;
    const activeObject = canvas.getActiveObject();
    if (activeObject) {
      fabric.loadSVGFromURL(url, (objects) => {
        objects.splice(0, 1);
        const item = fabric.util.groupSVGElements(objects);
        console.log('groupSVGElements ---> ', item);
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

export default ImageClipMaskHandlers;
