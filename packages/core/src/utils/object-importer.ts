import { FabricImage, Textbox, FabricObject, Shadow } from 'fabric';
import { nanoid } from 'nanoid';

import { Editor } from '../editor';
import { ILayer } from '../interface';
import { loadImageFromURL } from '../utils/image-loader';

export const updateObjectShadow = (object: FabricObject | any, options: any) => {
  if (options) {
    object.set({
      shadow: new Shadow(options),
    });
  } else {
    object.set({
      shadow: null,
    });
  }
};

export const updateObjectBounds = (element: FabricObject | any, options: Required<ILayer>) => {
  const { top, left, width, height } = element;
  if (isNaN(top) || isNaN(left)) {
    element.set({
      top: options.top + options.height / 2 - height / 2,
      left: options.left + options.width / 2 - width / 2,
    });
  }
};

class ObjectImporter {
  constructor(public editor: Editor) {}
  async import(item: ILayer, options: Required<ILayer>, inGroup: boolean = false): Promise<FabricObject> {
    let object: FabricObject;
    switch (item.type) {
      case 'textbox':
        object = await this.staticText(item, options, inGroup);
        break;
      case 'image':
        object = await this.staticImage(item, options, inGroup);
        break;
      default:
        throw new Error(`Unsupported object type: ${item.type}`);
    }
    return object;
  }
  public staticText(item: ILayer, options: Required<ILayer>, inGroup: boolean): Promise<Textbox> {
    return new Promise((resolve, reject) => {
      try {
        const baseOptions = this.getBaseOptions(item, options, inGroup);
        const itemTextBox = item as Textbox;
        const { textAlign, fontFamily, fontSize, charSpacing, lineHeight, text, underline, fill } = itemTextBox;

        const textOptions = {
          ...baseOptions,
          underline,
          width: baseOptions.width ? baseOptions.width : 240,
          fill: fill ? fill : '#333333',
          text: text ? text : 'Empty Text',
          ...(textAlign && { textAlign }),
          ...(fontFamily && { fontFamily }),
          ...(fontSize && { fontSize }),
          ...(charSpacing && { charSpacing }),
          ...(lineHeight && { lineHeight }),
        };

        const element = new Textbox(itemTextBox.text, textOptions);
        updateObjectBounds(element, options);
        updateObjectShadow(element, item.shadow);

        resolve(element);
      } catch (err) {
        reject(err);
      }
    });
  }
  public async staticImage(item: ILayer, options: Required<ILayer>, inGroup: boolean): Promise<FabricImage> {
    return new Promise(async (resolve, reject) => {
      try {
        const baseOptions = this.getBaseOptions(item, options, inGroup);
        const itemImage = item as FabricImage;
        const { cropX, cropY } = itemImage;
        const src = itemImage.getSrc?.() || (item as any).src || '';
        const image: any = await loadImageFromURL(src);

        const { width, height } = baseOptions;
        if (!width || !height) {
          baseOptions.width = image.width;
          baseOptions.height = image.height;
        }

        const element = new FabricImage(image, {
          ...baseOptions,
          cropX: cropX || 0,
          cropY: cropY || 0,
        });

        // 适配到 workarea 画布区域
        const workarea = this.editor.workareaHandler.getWorkarea();
        if (workarea) {
          const maxRatio = 0.8;
          const scaleX = (workarea.width * maxRatio) / element.width;
          const scaleY = (workarea.height * maxRatio) / element.height;
          const scale = Math.min(scaleX, scaleY, 1); // 不超过原始大小
          element.scale(scale);

          // 如果用户没有传入 left/top，则居中到 workarea
          const hasCustomPosition = item.left !== undefined || item.top !== undefined;
          if (!hasCustomPosition) {
            element.set({
              left: workarea.left + (workarea.width - element.getScaledWidth()) / 2,
              top: workarea.top + (workarea.height - element.getScaledHeight()) / 2,
            });
          }
        }

        updateObjectBounds(element, options);
        updateObjectShadow(element, item.shadow);

        resolve(element);
      } catch (err) {
        reject(err);
      }
    });
  }

  public getBaseOptions(item: ILayer, options: Required<ILayer>, inGroup: boolean) {
    const {
      id,
      name,
      left,
      top,
      width,
      height,
      scaleX,
      scaleY,
      stroke,
      strokeWidth,
      angle,
      opacity,
      flipX,
      flipY,
      skewX,
      skewY,
      originX,
      originY,
      type,
      fill,
    } = item as Required<ILayer>;
    let baseOptions = {
      id: id ? id : nanoid(6),
      name: name ? name : `${type}_${nanoid(6)}`,
      angle: angle ? angle : 0,
      top: inGroup ? top : options.top + top,
      left: inGroup ? left : options.left + left,
      width: width,
      height: height,
      originX: originX || 'left',
      originY: originY || 'top',
      scaleX: scaleX || 1,
      scaleY: scaleY || 1,
      fill: fill || '#000000',
      opacity: opacity ? opacity : 1,
      flipX: flipX ? flipX : false,
      flipY: flipY ? flipY : false,
      skewX: skewX ? skewX : 0,
      skewY: skewY ? skewY : 0,
      ...(stroke && { stroke }),
      strokeWidth: strokeWidth ? strokeWidth : 0,
      strokeDashArray: item.strokeDashArray ? item.strokeDashArray : null,
      strokeLineCap: item.strokeLineCap ? item.strokeLineCap : 'butt',
      strokeLineJoin: item.strokeLineJoin ? item.strokeLineJoin : 'miter',
      strokeUniform: item.strokeUniform || false,
      strokeMiterLimit: item.strokeMiterLimit ? item.strokeMiterLimit : 4,
      strokeDashOffset: item.strokeDashOffset ? item.strokeMiterLimit : 0,
    };
    return baseOptions;
  }
}

export default ObjectImporter;
