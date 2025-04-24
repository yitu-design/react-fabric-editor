
/**
 * 导出处理的程序
 * 1. 导出JSON
 * 2. 导出DataURL
 * 3. 导出Blob
 * ...
 */
import Handlers from './handlers';

interface ExportOption {
  format: 'jpeg' | 'png';
  quality: number;
  multiplier: number;
}

/**
 * 导出程序
 */
class ExportHandlers {
  constructor(private handlers: Handlers) {}

  /**
   * 获取导出选项的参数
   * @returns
   */
  private _getSaveOption({ format = 'png', quality = 1, multiplier = 1 }: ExportOption) {
    const workarea = this.handlers.canvas.getObjects().find((item: fabric.Object) => item.id === 'workarea');
    const { left, top, width, height } = workarea as fabric.Object;
    const option = {
      format,
      quality,
      multiplier,
      width,
      height,
      left,
      top,
    };
    return option;
  }

  /**
   * 导出JSON
   * toDatalessJSON 精简版的画布数据
   * 对于图片对象，只保存图片的URL引用，而不是完整的图片数据
   * 生成的 JSON 文件体积较小
   * 适用于需要保存画布结构但不需要完整图片数据的场景
   * @returns JSON
   */
  exportJSON() {
    return this.handlers.canvas.toDatalessJSON(this.handlers.propertiesToInclude);
  }

  /**
   * 导出JSON数据
   * 导出完整的画布数据，包括所有对象的详细信息
   * 对于图片对象，会包含完整的图片数据（Base64格式）
   * 生成的 JSON 文件体积较大
   * 适用于需要完整保存画布状态的场景
   */
  toJSON() {
    return this.handlers.canvas.toJSON(this.handlers.propertiesToInclude);
  }

  /**
   * 导出canvas的DataURL
   *    - 导出canvas的DataURL数据
   * @returns
   */
  toDataURL({ format = 'png', quality = 1, multiplier = 1 }: ExportOption) {
    const option = this._getSaveOption({ format, quality, multiplier });
    // TODO：需要优化，有放大编辑的场景，贸然去改视窗会破坏体验
    this.handlers.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    return this.handlers.canvas.toDataURL(option);
  }

  /**
   * 导出canvas的Blob
   *    - 导出canvas的Blob数据
   * @returns
   */
  toBlob({ format = 'png', quality = 1, multiplier = 1 }: ExportOption) {
    const option = this._getSaveOption({ format, quality, multiplier });
    // 导出的参数
    console.log('option ---> ', option);
  }
}

export default ExportHandlers;
