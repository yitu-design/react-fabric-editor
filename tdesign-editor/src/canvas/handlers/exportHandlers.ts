import Handlers from './handlers';

/**
 * 导出程序
 */
class ExportHandlers {
  constructor(private handlers: Handlers) {}

  /**
   * 获取导出选项的参数
   * @returns
   */
  private _getSaveOption(format: 'jpeg' | 'png', quality: number, multiplier: number) {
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
  toDataURL() {}

  /**
   * 导出canvas的Blob
   *    - 导出canvas的Blob数据
   * @returns
   */
  toBlob() {}
}

export default ExportHandlers;
