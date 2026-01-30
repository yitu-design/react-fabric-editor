import { filters, FabricImage } from 'fabric';
import Base from './Base';

const { Blur } = filters;

export const FILTER_TYPES = ['blur'];

export interface IFilter {
  type: (typeof FILTER_TYPES)[number];
  [key: string]: any;
}

class ImageFiltersHandler extends Base {
  /**
   * Create filter by type
   */
  createFilter = (_filter: IFilter) => {};

  /**
   * Create filter by types
   */
  createFilters = (_filters: IFilter[]) => {};

  /**
   * Apply filter in image
   * @param {number} index - Filter index
   * @param {object | null} filter - Fabric filter instance or null to remove
   * @param {FabricImage} [imageObj] - Target image object
   */
  applyFilter = (index: number, filter: InstanceType<typeof filters.BaseFilter> | null, imageObj?: FabricImage): void => {
    const obj = imageObj || (this.canvas.getActiveObject() as FabricImage);
    if (obj.filters) {
      // @ts-expect-error - Fabric filter array accepts null to remove filter
      obj.filters[index] = filter;
      obj.applyFilters();
      this.canvas.requestRenderAll();
    }
  };

  /**
   * Apply blur in image
   * @param {boolean} [blur=false]
   * @param {number} [value]
   * @param {fabric.Image} imageObj
   */
  applyBlur = (blur = false, value?: number, imageObj?: FabricImage): void => {
    this.applyFilter(0, new Blur({ blur: value }), imageObj);
  };
}

export default ImageFiltersHandler;
