import {
  FabricImage,
  ImageSource,
  FabricObject,
  TClassProperties,
  classRegistry,
  util,
  Point,
  TPointerEventInfo,
  TPointerEvent,
  Path,
  Canvas,
  TMat2D,
  config,
  TOptions,
  ImageProps,
} from 'fabric';
import {
  isolateObjectForEdit,
  unisolateObjectForEdit,
  canvasMouseUp,
  canvasMouseDown,
  canvasMouseMove,
} from '../cropping/cropping.mixin';
import {
  croppingControlSet,
  flipXCropControls,
  flipXYCropControls,
  flipYCropControls,
  defaultControls,
} from './cropping.controls';
import { fireCropImageEvent } from './cropping.controls.handlers';

export function containsPoint(pointer: { x: number; y: number }, points: Array<{ x: number; y: number }>) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const xi = points[i].x;
    const yi = points[i].y;
    const xj = points[j].x;
    const yj = points[j].y;
    const intersect = yi > pointer.y !== yj > pointer.y && pointer.x < ((xj - xi) * (pointer.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

interface CropImageInstance extends FabricImage {
  isCropping?: boolean;
  cropKey?: string;
  cropPath?: string;
  cropLinesColor?: string;
  cropBorderColor?: string;
  cropBorderScaleFactor?: number;
  cropCornerStyle?: string;
  cropDarkLayer?: string;
  croppingBeforeVals?: string[];
  moveTransformationMatrix?: TMat2D;
  changeToPositionMatrix?: TMat2D;
  cropAnchorPoint?: { x: number; y: number };
  _drawCroppingLines(ctx: CanvasRenderingContext2D): void;
  _drawCroppingPath(ctx: CanvasRenderingContext2D): void;
  onDeselectEvent?(isOff?: boolean): void;
  onMousedbclickEvent?(): void;
  cropModeHandlerMoveImage?(): void;
  resetCropModeAnchors?(): void;
  cropBeforeHelper?(transform: any): void;
}

class CropImage extends FabricImage implements CropImageInstance {
  static type = 'CropImage';
  cropKey?: string;
  lastEventTop?: number;
  lastEventLeft?: number;
  lastTop?: number;
  lastLeft?: number;
  cropBorderColor: '#43b9d3';
  cropBorderScaleFactor: 2;
  cropCornerStyle: 'default';
  cropDarkLayer: '#16191e';
  cropLinesColor: '#f6f7fa';
  croppingBeforeVals: ['stroke', 'strokeWidth', 'cornerSize'];

  isCropping = true;

  moveTransformationMatrix!: TMat2D;
  changeToPositionMatrix!: TMat2D;

  constructor(element: ImageSource, options?: any) {
    super(element, { filters: [], ...options });
  }

  public get __isCropping() {
    return this.isCropping;
  }

  public set __isCropping(value) {
    this.isCropping = value;
    if (this.__isCropping) {
      this.onMousedbclickEvent();
    }
  }

  /**
   * 启动裁剪的核心程序
   */
  onMousedbclickEvent() {
    const fabricCanvas = this.canvas;
    if (!fabricCanvas) return;
    isolateObjectForEdit(this);
    this.lastEventTop = this.top;
    this.lastEventLeft = this.left;
    this.setupDragMatrix();
    this.bindCropModeHandlers();
    this.controls = croppingControlSet;
    if (this.flipX && !this.flipY) {
      this.controls = flipXCropControls;
    }
    if (this.flipY && !this.flipX) {
      this.controls = flipYCropControls;
    }
    if (this.flipX && this.flipY) {
      this.controls = flipXYCropControls;
    }
    if (this.scaleX != this.scaleY) {
      this.setControlsVisibility({ tlS: false, trS: false, blS: false, brS: false });
    } else {
      this.setControlsVisibility({ tlS: true, trS: true, blS: true, brS: true });
    }
    this.setCoords();
    fabricCanvas.centeredKey = null;
    fabricCanvas.altActionKey = null;
    fabricCanvas.selection = false;
  }

  // 绑定事件
  bindCropModeHandlers() {
    this.unbindCropModeHandlers();
    this.on('moving', this.cropModeHandlerMoveImage);
    this.on('mousedown', this.resetCropModeAnchors);

    this.canvas!.on('before:transform', this.cropBeforeHelper);
    this.canvas!.on('mouse:up', canvasMouseUp);
    this.canvas!.on('mouse:down', canvasMouseDown);
    this.canvas!.on('mouse:move', canvasMouseMove);
  }

  unbindCropModeHandlers() {
    this.off('moving', this.cropModeHandlerMoveImage);
    this.off('mousedown', this.resetCropModeAnchors);
    this.canvas!.off('before:transform', this.cropBeforeHelper);
    this.canvas!.off('mouse:up', canvasMouseUp);
    this.canvas!.off('mouse:down', canvasMouseDown);
    this.canvas!.off('mouse:move', canvasMouseMove);
  }

  /**
   * 确定裁剪
   * @param isOff 是否不触发完成事件
   * @returns
   */
  onDeselectEvent(isOff?: boolean) {
    const fabricCanvas = this.canvas;
    if (!fabricCanvas) return;
    unisolateObjectForEdit(this);
    delete this.lastEventTop;
    delete this.lastEventLeft;
    this.unbindCropModeHandlers();
    fabricCanvas.centeredKey = Canvas.prototype.centeredKey;
    fabricCanvas.altActionKey = Canvas.prototype.altActionKey;
    fabricCanvas.selection = true;
    this.controls = defaultControls();
    this.setCoords();
    if (!isOff) {
      fireCropImageEvent(this);
    }
  }

  getOriginalElementWidth() {
    // @ts-ignore
    return this._originalElement ? this._originalElement.naturalWidth || this._originalElement.width : 0;
  }

  getOriginalElementHeight() {
    // @ts-ignore
    return this._originalElement ? this._originalElement.naturalHeight || this._originalElement.height : 0;
  }

  getElementWidth() {
    // @ts-ignore
    return this._element ? this._element.naturalWidth || this._element.width : 0;
  }

  getElementHeight() {
    // @ts-ignore
    return this._element ? this._element.naturalHeight || this._element.height : 0;
  }

  // 渲染函数
  _render(ctx: CanvasRenderingContext2D) {
    // ctx can be either the cacheCtx or the main ctx.
    // we want to disable shadow on the main one since on the cache the shadow is never set.
    // this._setCStroke(ctx);
    // const originalstrokeWidth = this.strokeWidth;
    const width = this.width || 0;
    const height = this.height || 0;
    const elementToDraw = this._element;
    ctx.save();
    if (this.isCropping) {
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
    this._drawCroppingLines(ctx);
    this._drawCroppingPath(ctx);
    ctx.restore();
  }

  _drawCroppingLines(ctx: CanvasRenderingContext2D) {
    if (!this.isCropping || !this.canvas || this.cropKey) {
      return;
    }
    const w = this.width;
    const zoom = this.canvas.getZoom() * config.devicePixelRatio;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.globalAlpha = 1;
    ctx.strokeStyle = this.cropLinesColor || '#f6f7fa';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + w / 3, -this.height / 2);
    ctx.lineTo(-w / 2 + w / 3, this.height / 2);
    ctx.moveTo(-w / 2 + (2 * w) / 3, -this.height / 2);
    ctx.lineTo(-w / 2 + (2 * w) / 3, this.height / 2);
    ctx.moveTo(-w / 2, -this.height / 2 + this.height / 3);
    ctx.lineTo(w / 2, -this.height / 2 + this.height / 3);
    ctx.moveTo(-w / 2, -this.height / 2 + (2 * this.height) / 3);
    ctx.lineTo(w / 2, -this.height / 2 + (2 * this.height) / 3);
    ctx.scale(1 / (this.scaleX * zoom), 1 / (this.scaleY * zoom));
    ctx.stroke();
    ctx.restore();
  }

  _drawCroppingPath(ctx: CanvasRenderingContext2D) {
    if (!this.isCropping || !this.canvas || !this.cropKey) return;
    const zoom = this.canvas.getZoom() * config.devicePixelRatio;
    ctx.save();
    ctx.lineWidth = 1;
    ctx.globalAlpha = 1;
    ctx.strokeStyle = this.cropLinesColor || '#f6f7fa';
    // this.cropPath = CLIPPATHS[this.cropKey as ClipPathType].createPath(this.width, this.height);
    // ctx.stroke(new Path2D(this.cropPath));
    ctx.scale(1 / (this.scaleX * zoom), 1 / (this.scaleY * zoom));
    ctx.restore();
  }

  drawBorders(ctx: CanvasRenderingContext2D, options: any, styleOverride: any) {
    this._renderCroppingBorders(ctx);
    super.drawBorders(ctx, options, styleOverride);
  }

  _renderCroppingBorders(ctx: CanvasRenderingContext2D) {
    if (this.__isCropping) {
      ctx.save();
      const multX = this.canvas?.viewportTransform[0] || 1;
      const multY = this.canvas?.viewportTransform[3] || 1;
      const scaling = this.getObjectScaling();
      if (this.flipX) {
        scaling.x *= -1;
      }
      if (this.flipY) {
        scaling.y *= -1;
      }
      const elWidth = this.getElementWidth() * multX * scaling.x;
      const elHeight = this.getElementHeight() * multY * scaling.y;
      const { width, height } = this;
      const imageCopyX = (-this.cropX - width / 2) * multX * scaling.x;
      const imageCopyY = (-this.cropY - height / 2) * multY * scaling.y;
      ctx.strokeStyle = FabricObject.prototype.borderColor;
      ctx.strokeRect(imageCopyX, imageCopyY, elWidth, elHeight);
      ctx.restore();
    }
  }

  resetCropModeAnchors() {
    this.lastEventTop = this.top;
    this.lastEventLeft = this.left;
    this.lastTop = undefined;
    this.lastLeft = undefined;
  }

  setupDragMatrix() {
    this.moveTransformationMatrix = util.invertTransform(this.calcTransformMatrix());
    this.changeToPositionMatrix = this.calcTransformMatrix().concat() as TMat2D;
    this.moveTransformationMatrix[4] = 0;
    this.moveTransformationMatrix[5] = 0;
    this.changeToPositionMatrix[4] = 0;
    this.changeToPositionMatrix[5] = 0;
  }

  // this is a canvas level event. so `THIS` is the canvas
  cropBeforeHelper({ transform }: any) {
    // the idea here is to see how the image is positioned
    // and fix the corner that should not move.
    const { action, target } = transform;
    if (action.substring(0, 5) === 'scale') {
      // give us the current position of the opposite corner
      target.cropAnchorPoint = target.translateToOriginPoint(
        target.getCenterPoint(),
        transform.originX,
        transform.originY
      );
    }
  }

  cropModeHandlerMoveImage() {
    if (!this.isCropping) {
      return;
    }
    const lastTop = this.lastTop === undefined ? this.lastEventTop : this.lastTop;
    const lastLeft = this.lastLeft === undefined ? this.lastEventLeft : this.lastLeft;
    const changeVector = new Point(lastLeft! - this.left, lastTop! - this.top);
    const correctMovement = util.transformPoint(changeVector, this.moveTransformationMatrix);
    const width = this.getElementWidth();
    const height = this.getElementHeight();
    const changeX = correctMovement.x;
    const changeY = correctMovement.y;
    let cropX = this.cropX + changeX;
    let cropY = this.cropY + changeY;
    const limitChangeVector = { x: changeX, y: changeY };
    if (cropX < 0) {
      limitChangeVector.x = -this.cropX;
      cropX = 0;
    } else if (cropX + this.width > width) {
      cropX = width - this.width;
      limitChangeVector.x = width - this.cropX - this.width;
    }
    if (cropY < 0) {
      limitChangeVector.y = -this.cropY;
      cropY = 0;
    } else if (cropY + this.height > height) {
      cropY = height - this.height;
      limitChangeVector.y = height - this.cropY - this.height;
    }
    this.cropX = cropX;
    this.cropY = cropY;
    this.lastTop = this.top;
    this.lastLeft = this.left;
    this.top = this.lastEventTop || 0;
    this.left = this.lastEventLeft || 0;
  }

  static async fromObject(
    { filters: f, resizeFilter: rf, src, crossOrigin, ...object }: any,
    options?: { signal: AbortSignal }
  ): Promise<CropImage> {
    if (object.originSrc && object.effects) src = object.originSrc;
    if (object.originWidth && object.effects) object.width = object.originWidth;
    if (object.originHeight && object.effects) object.height = object.originHeight;
    return Promise.all([
      util.loadImage(src, { ...options, crossOrigin }),
      f && util.enlivenObjects(f, options),
      rf && util.enlivenObjects([rf], options),
      util.enlivenObjectEnlivables(object, options),
      // @ts-ignore
    ]).then(([el, filters = [], [resizeFilter] = [], hydratedProps = {}]) => {
      const cropimage = new this(el, {
        ...object,
        src,
        crossOrigin,
        filters,
        resizeFilter,
        ...hydratedProps,
      });
      //   cropimage.renderMask();
      return cropimage;
    });
  }
}

const imageDefaultValues: Partial<TClassProperties<CropImage>> = {
  strokeWidth: 0,
  srcFromAttribute: false,
  minimumScaleTrigger: 0.5,
  cropX: 0,
  cropY: 0,
  imageSmoothing: true,
};

Object.assign(CropImage.prototype, {
  cacheProperties: ['cropX', 'cropY'],
  ...imageDefaultValues,
});

classRegistry.setClass(CropImage);
classRegistry.setSVGClass(CropImage);

export default CropImage;
