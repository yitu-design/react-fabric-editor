import { FabricObject, Shadow } from 'fabric';
import { ILayer } from '../interface';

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
