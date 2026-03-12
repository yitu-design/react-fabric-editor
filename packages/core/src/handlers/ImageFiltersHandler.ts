import { FabricImage, filters, ActiveSelection } from 'fabric';
import Base from './Base';

// UI类型
export const uiType = {
  SELECT: 'select',
  COLOR: 'color',
  NUMBER: 'number',
};

// 无参数滤镜
const noParamsFilters = {
  BlackWhite: false,
  Brownie: false,
  Vintage: false,
  Kodachrome: false,
  technicolor: false,
  Polaroid: false,
  Invert: false,
  Sepia: false,
};

// 有参数滤镜
export const paramsFilters = [
  {
    type: 'Brightness',
    status: false,
    params: [
      {
        key: 'brightness',
        value: 0,
        uiType: uiType.NUMBER,
        min: -1,
        max: 1,
        step: 0.01,
      },
    ],
  },
  {
    type: 'Contrast',
    status: false,
    params: [
      {
        key: 'contrast',
        value: 0,
        uiType: uiType.NUMBER,
        min: -1,
        max: 1,
        step: 0.01,
      },
    ],
  },
  {
    type: 'Saturation',
    status: false,
    params: [
      {
        key: 'saturation',
        value: 0,
        uiType: uiType.NUMBER,
        min: -1,
        max: 1,
        step: 0.01,
      },
    ],
  },
  {
    type: 'Vibrance',
    status: false,
    params: [
      {
        key: 'vibrance',
        value: 0,
        uiType: uiType.NUMBER,
        min: -1,
        max: 1,
        step: 0.01,
      },
    ],
  },
  {
    type: 'HueRotation',
    status: false,
    params: [
      {
        key: 'rotation',
        value: 0,
        uiType: uiType.NUMBER,
        min: -1,
        max: 1,
        step: 0.01,
      },
    ],
  },
  {
    type: 'Noise',
    status: false,
    params: [
      {
        key: 'noise',
        value: 0,
        uiType: uiType.NUMBER,
        min: -1,
        max: 1000,
        step: 0.1,
      },
    ],
  },
  {
    type: 'Pixelate',
    status: false,
    params: [
      {
        key: 'blocksize',
        value: 0.01,
        uiType: uiType.NUMBER,
        min: 0.01,
        max: 100,
        step: 0.01,
      },
    ],
  },
  {
    type: 'Blur',
    status: false,
    params: [
      {
        key: 'blur',
        value: 0,
        uiType: uiType.NUMBER,
        min: 0,
        max: 1,
        step: 0.01,
      },
    ],
  },
  {
    type: 'Grayscale',
    status: false,
    params: [
      {
        key: 'mode',
        value: 'average',
        uiType: uiType.SELECT,
        list: ['average', 'lightness', 'luminosity'],
      },
    ],
  },
  {
    type: 'RemoveColor',
    status: false,
    params: [
      {
        key: 'color',
        value: '',
        uiType: uiType.COLOR,
      },
      {
        key: 'distance',
        value: 0,
        uiType: uiType.NUMBER,
        min: 0,
        max: 1,
        step: 0.01,
      },
    ],
  },
];

export interface BlurFilter {
  blur: number;
}

export const FILTER_TYPES = ['blur'];

export interface IFilter {
  type: (typeof FILTER_TYPES)[number];
  [key: string]: any;
}

class ImageFiltersHandler extends Base {
  /**
   * Change filter class name to fabric's, especially capitalizing first letter
   * @param {string} type - Filter type
   * @example
   * 'grayscale' -> 'Grayscale'
   * @returns {string} Fabric filter class name
   */
  private _getFabricFilterType(type: string): string {
    return type.charAt(0).toUpperCase() + type.slice(1);
  }

  /**
   * 无参数滤镜修改状态
   * @param type
   * @param value
   */
  changeFilters(type: string, value: any) {}

  /**
   * 有参数滤镜修改状态
   * @param type
   */
  changeFiltersByParams(type: string) {}

  /**
   * 设置滤镜值
   * @param type
   * @param key
   * @param value
   */
  _changeAttr(type: string, key: string, value: any) {
    const activeObject = this.canvas.getActiveObject();

    // Handle multi-selection
    if (activeObject instanceof ActiveSelection) {
      const selectedObjects = activeObject.getObjects();
      selectedObjects.forEach((obj: any) => {
        if (obj.type === 'image') {
          const itemFilter = this.getFilter(type, obj);
          if (itemFilter) {
            (itemFilter as any)[key] = value;
          } else {
            const imgFilter = this._createFilter(obj, type);
            (imgFilter as any)[key] = value;
          }
          obj.applyFilters();
        }
      });
    } else if (activeObject && activeObject.type === 'image') {
      const activeObjectImg = activeObject as FabricImage;
      // Handle single image selection
      const itemFilter = this.getFilter(type, activeObjectImg);
      if (itemFilter) {
        (itemFilter as any)[key] = value;
      } else {
        const imgFilter = this._createFilter(activeObjectImg, type);
        (imgFilter as any)[key] = value;
      }
      activeObjectImg.applyFilters();
    }

    this.editor.historyHandler.saveDebounced('update');

    this.canvas.renderAll();
  }

  /**
   * Create filter instance
   * @param {fabric.Image} sourceImg - Source image to apply filter
   * @param {string} type - Filter type
   * @param {Object} [options] - Options of filter
   * @returns {Object} Fabric object of filter
   * @private
   */
  _createFilter(sourceImg: FabricImage, type: string, options?: any) {
    const activeObject = this.canvas.getActiveObject();
    let filterObj;
    // capitalize first letter for matching with fabric image filter name
    const fabricType = this._getFabricFilterType(type);
    const ImageFilter = (filters as any)[fabricType];

    if (ImageFilter) {
      filterObj = new ImageFilter(options);
      filterObj.options = options;

      // Handle both single image and multi-selection
      if (activeObject instanceof ActiveSelection) {
        // Apply filter to all selected images in ActiveSelection
        const selectedObjects = activeObject.getObjects();
        selectedObjects.forEach((obj: any) => {
          if (obj.type === 'image') {
            const newFilter = new ImageFilter(options);
            newFilter.options = options;
            obj.filters.push(newFilter);
            obj.applyFilters();
          }
        });
      } else if (sourceImg) {
        // Single image selection
        sourceImg.filters.push(filterObj);
        sourceImg.applyFilters();
      }
    }

    this.canvas.renderAll();

    this.editor.historyHandler.saveDebounced('update');
    return filterObj;
  }

  /**
   * Get applied filter instance
   * @param {fabric.Image} sourceImg - Source image to apply filter
   * @param {string} type - Filter type
   * @returns {Object} Fabric object of filter
   * @private
   */
  getFilter(type: string, sourceImg?: FabricImage) {
    let imgFilter = null;
    let currentImg = sourceImg || (this.canvas.getActiveObject() as FabricImage);
    if (currentImg && currentImg.type === 'image') {
      const fabricType = this._getFabricFilterType(type);
      const { length } = currentImg.filters;
      let item, i;

      for (i = 0; i < length; i += 1) {
        item = currentImg.filters[i];
        if (item.type === fabricType) {
          imgFilter = item;
          break;
        }
      }
    }

    return imgFilter;
  }

  /**
   * Remove applied filter instance
   * @param {fabric.Image} sourceImg - Source image to apply filter
   * @param {string} type - Filter type
   * @private
   */
  _removeFilter(sourceImg?: FabricImage, type?: string) {
    const activeObject = this.canvas.getActiveObject();
    const fabricType = this._getFabricFilterType(type || '');

    // Handle multi-selection
    if (activeObject instanceof ActiveSelection) {
      const selectedObjects = activeObject.getObjects();
      selectedObjects.forEach((obj: any) => {
        if (obj.type === 'image') {
          obj.filters = obj.filters.filter((value: any) => value.type !== fabricType);
          obj.applyFilters();
        }
      });
    } else if (activeObject && activeObject.type === 'image') {
      const activeObjectImg = activeObject as FabricImage;
      // Handle single image selection
      activeObjectImg.filters = activeObjectImg.filters.filter((value: any) => value.type !== fabricType);
      activeObjectImg.applyFilters();
    } else if (sourceImg) {
      // Backward compatibility: support direct image parameter
      sourceImg.filters = sourceImg.filters.filter(value => value.type !== fabricType);
      sourceImg.applyFilters();
    }

    this.canvas.renderAll();

    this.editor.historyHandler.saveDebounced('update');
  }
}

export default ImageFiltersHandler;
