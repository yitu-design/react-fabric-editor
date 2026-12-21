/**
 * 图片裁剪处理
 */
import { FabricImage } from 'fabric';

import Base from './Base';
import CropImage from './cropping/CropImage';
import { generateObjectId } from '../utils/id';

class ImageCropHandler extends Base {
  private originIndex: number = 0; // 原图层的索引
  private originSrc: string; // 原图的src
  private isCropping: boolean = false; // 给UI层用的判断是否在裁剪
  private cropStartToken = 0; // 用于丢弃切页/重置后仍在途的 cropStart 异步回调
  public originImg: FabricImage; // 原图
  public cropImg: CropImage; // 裁剪元素

  /**
   * 开始图片裁剪
   * @param imgElement
   * @param index
   * @param orginSrc
   */
  cropStart(imgElement: FabricImage, index = 0, orginSrc: string) {
    const token = ++this.cropStartToken;
    this.isCropping = true;
    this.editor.guidelinesHandler?.disable();

    this.originImg = imgElement;
    this.originIndex = index;
    this.originSrc = orginSrc;

    imgElement
      .clone()
      .then((img: FabricImage) => {
        if (token !== this.cropStartToken || !this.isCropping) return;
        let options = img.toJSON();
        delete options.type;
        // 裁剪对时候暂时删除一些效果
        delete options.clipPath;
        delete options.filters;
        delete options.strokeWidth;
        delete options.stroke;

        options.id = generateObjectId(); // 更新一下id

        this.cropImg = new CropImage(img._originalElement, options);
        this.canvas.add(this.cropImg);
        this.canvas.setActiveObject(this.cropImg);
        this.cropImg.onMousedbclickEvent(); // 启动裁剪
        // 暂时删除原来的img
        this.canvas.remove(this.originImg);
        this.canvas.renderAll();
      })
      .catch(err => {
        console.log('裁剪拷贝图失败', err);
      });
  }

  /**
   * 完成裁剪
   * @param cropImg 裁剪处理后的图
   */
  cropDone(cropImg: CropImage) {
    this.isCropping = false;
    this.editor.guidelinesHandler?.enable();
    const originImgData = this.originImg.toJSON();
    delete cropImg.id; // 不能用裁剪元素的id
    const newImgData = Object.assign({}, originImgData, cropImg);
    newImgData.src = this.originSrc;
    delete newImgData.type;
    // delete newImgData.cropModeEnabled;
    delete newImgData.clipPath; // img的clipPath需要单独设置，不能作为对象直接构建的

    const newImg = new FabricImage(this.originImg._originalElement, newImgData);
    this.canvas.add(newImg);
    // 设置回去图层
    // newImg.moveTo(this.originIndex);
    this.canvas.moveObjectTo(newImg, this.originIndex);
    // 把一些效果设置回去
    // clipPath 需要适配裁剪后的尺寸变化
    if (this.originImg.clipPath) {
      const originWidth = this.originImg.width * this.originImg.scaleX;
      const originHeight = this.originImg.height * this.originImg.scaleY;
      const newWidth = newImg.width * newImg.scaleX;
      const newHeight = newImg.height * newImg.scaleY;

      // 计算缩放比例
      const scaleRatioX = newWidth / originWidth;
      const scaleRatioY = newHeight / originHeight;

      // 克隆 clipPath 并调整
      this.originImg.clipPath.clone().then(clonedClipPath => {
        clonedClipPath.scaleX = (clonedClipPath.scaleX || 1) * scaleRatioX;
        clonedClipPath.scaleY = (clonedClipPath.scaleY || 1) * scaleRatioY;
        // clipPath 的位置也需要按比例调整
        clonedClipPath.left = (clonedClipPath.left || 0) * scaleRatioX;
        clonedClipPath.top = (clonedClipPath.top || 0) * scaleRatioY;
        newImg.clipPath = clonedClipPath;
        this.canvas.renderAll();
      });
    }
    newImg.filters = this.originImg.filters;
    newImg.strokeWidth = this.originImg.strokeWidth;
    newImg.stroke = this.originImg.stroke;
    newImg.applyFilters();

    this.canvas.setActiveObject(newImg);

    // 删除裁剪元素
    setTimeout(() => {
      this.canvas.remove(this.cropImg);
      this.canvas.renderAll();
      console.log('裁剪完成');
      this.editor.historyHandler?.save('update');
    });
  }

  /**
   * 取消裁剪
   */
  cropCancel() {
    this.cropStartToken++;
    this.isCropping = false;
    this.editor.guidelinesHandler?.enable();

    const canvasObjects = this.canvas?.getObjects() ?? [];
    const originOnCanvas = this.originImg && canvasObjects.includes(this.originImg);
    const cropOnCanvas = this.cropImg && canvasObjects.includes(this.cropImg);

    if (this.originImg && !originOnCanvas) {
      this.canvas.add(this.originImg);
      this.canvas.moveObjectTo(this.originImg, this.originIndex);
    } else if (this.originImg && originOnCanvas) {
      this.canvas.moveObjectTo(this.originImg, this.originIndex);
    }

    if (this.cropImg && cropOnCanvas) {
      this.cropImg.onDeselectEvent?.(true);
      this.canvas.remove(this.cropImg);
    }

    if (this.originImg && canvasObjects.includes(this.originImg)) {
      this.canvas.setActiveObject(this.originImg);
    } else {
      this.canvas.discardActiveObject();
    }

    this.canvas?.renderAll();
    this.originImg = undefined as unknown as FabricImage;
    this.cropImg = undefined as unknown as CropImage;
  }

  /**
   * 切页 / 清空画布后强制复位裁剪状态（不操作已销毁的对象）
   */
  reset() {
    this.cropStartToken++;
    this.isCropping = false;
    this.editor.guidelinesHandler?.enable();
    this.originImg = undefined as unknown as FabricImage;
    this.cropImg = undefined as unknown as CropImage;
  }

  /**
   * 当前是否正在进行裁剪
   * @returns 是否正在进行裁剪
   * */
  isCroping() {
    return this.isCropping;
  }
}

export default ImageCropHandler;
