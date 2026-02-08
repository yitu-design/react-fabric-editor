/**
 * 图片裁剪处理
 */
import { FabricImage } from 'fabric';

import Base from './Base';
import CropImage from './cropping/CropImage';
import { nanoid } from 'nanoid';

class ImageCropHandler extends Base {
  private originIndex: number = 0; // 原图层的索引
  private originSrc: string; // 原图的src
  private isCropping: boolean = false; // 给UI层用的判断是否在裁剪
  public originImg: FabricImage; // 原图
  public cropImg: CropImage; // 裁剪元素

  /**
   * 开始图片裁剪
   * @param imgElement
   * @param index
   * @param orginSrc
   */
  cropStart(imgElement: FabricImage, index = 0, orginSrc: string) {
    this.isCropping = true;

    this.originImg = imgElement;
    this.originIndex = index;
    this.originSrc = orginSrc;

    imgElement
      .clone()
      .then((img: FabricImage) => {
        let options = img.toJSON();
        delete options.type;
        // 裁剪对时候暂时删除一些效果
        delete options.clipPath;
        delete options.filters;
        delete options.strokeWidth;
        delete options.stroke;

        options.id = nanoid(6); // 更新一下id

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
  cropDone() {}

  /**
   * 取消裁剪
   */
  cropCancel() {}

  /**
   * 当前是否正在进行裁剪
   * @returns 是否正在进行裁剪
   * */
  isCroping() {
    return this.isCropping;
  }
}

export default ImageCropHandler;
