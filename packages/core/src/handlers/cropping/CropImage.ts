import { FabricImage, ImageSource, FabricObject, TClassProperties, classRegistry } from 'fabric';
import { addCropImageInteractions } from '../cropping/cropping.mixin';

class CropImage extends FabricImage {
  static type = 'CropImage';
  public cropModeEnabled = true;
  constructor(element: ImageSource, options?: any) {
    super(element, { filters: [], ...options });
  }

  getElementWidth() {
    // @ts-ignore
    return this._element ? this._element.naturalWidth || this._element.width : 0;
  }

  getElementHeight() {
    // @ts-ignore
    return this._element ? this._element.naturalHeight || this._element.height : 0;
  }

  _render(ctx: CanvasRenderingContext2D) {
    // ctx can be either the cacheCtx or the main ctx.
    // we want to disable shadow on the main one since on the cache the shadow is never set.
    // this._setCStroke(ctx);
    // const originalstrokeWidth = this.strokeWidth;
    const width = this.width || 0;
    const height = this.height || 0;
    const elementToDraw = this._element;
    ctx.save();
    if (this.cropModeEnabled) {
      this._removeShadow(ctx); // main context
      ctx.globalAlpha = 0.5;
      const elWidth = this.getElementWidth();
      const elHeight = this.getElementHeight();
      const imageCopyX = -(this.cropX || 0) - width / 2;
      const imageCopyY = -(this.cropY || 0) - height / 2;
      ctx.drawImage(elementToDraw, imageCopyX, imageCopyY, elWidth, elHeight);
      ctx.globalAlpha = 1;
    }
    super._render(ctx);
    // this._drawCroppingLines(ctx);
    // this._drawCroppingPath(ctx);
    ctx.restore();
  }
}

const imageDefaultValues: Partial<TClassProperties<CropImage>> = {
  //   type: 'CropImage',
  strokeWidth: 10,
  srcFromAttribute: false,
  minimumScaleTrigger: 0.5,
  cropX: 0,
  cropY: 0,
  imageSmoothing: true,
  cropModeEnabled: true,
};

Object.assign(CropImage.prototype, {
  cacheProperties: [...FabricObject.cacheProperties, 'cropX', 'cropY'],
  ...imageDefaultValues,
  ...addCropImageInteractions(),
});

classRegistry.setClass(CropImage);
classRegistry.setSVGClass(CropImage);

export default CropImage;
