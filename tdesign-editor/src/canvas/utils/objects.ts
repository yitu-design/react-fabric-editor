/**
 * 生成fabric对象的工具
 */
import { fabric } from 'fabric';

export const CanvasObjects = {
  textbox: {
    render: (options) => {
      const { text, ...textOptions } = options;
      return new fabric.Textbox(text, textOptions);
    },
  },
  image: {
    render: async (options) => {
      const { src, ...imageOptions } = options;
      const imageElement = await new Promise<fabric.Image>((resolve) => {
        fabric.Image.fromURL(
          src,
          (imgEl) => {
            resolve(imgEl);
          },
          { crossOrigin: 'anonymous' },
        );
      });
      Object.keys(imageOptions).forEach((key: string) => {
        const typedKey = key as keyof fabric.Image;
        if (imageOptions[typedKey] !== undefined) {
          imageElement.set(typedKey, imageOptions[typedKey]);
        }
      });
      return imageElement;
    },
  },
  figure: {
    render: async (options) => {
      const { url, ...figureOptions } = options;
      const figureElement = await new Promise<fabric.Group>((resolve) => {
        fabric.loadSVGFromURL(url, (objects) => {
          objects.splice(0, 1);
          const svgGroup = fabric.util.groupSVGElements(objects);
          resolve(svgGroup as fabric.Group);
        });
      });
      Object.keys(figureOptions).forEach((key: string) => {
        const typedKey = key as keyof fabric.Group;
        if (figureOptions[typedKey] !== undefined) {
          figureElement.set(typedKey, figureOptions[typedKey]);
        }
      });
      return figureElement;
    },
  },
};
