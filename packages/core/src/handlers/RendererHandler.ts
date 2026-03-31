import { FabricImage, StaticCanvas } from 'fabric';
import Base from './Base';
import { patchImageRender, ImageStrokeOptions } from './ImageStrokeHandler';

export interface ExportOptions {
  multiplier: number;
  format?: 'jpeg' | 'png' | 'webp';
  quality?: number;
  enableRetinaScaling?: boolean;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  filter?: (object: any) => boolean;
}

// 渲染处理器
class RendererHandler extends Base {
  /**
   * 准备导出用的 JSON：将所有对象坐标归一化（以 workarea 左上角为原点）
   * 解决 onDragging 调整画布后 workarea 有偏移导致导出错位的问题
   */
  private prepareExportJSON() {
    const workarea = this.editor.workareaHandler.getWorkarea();
    const json = this.canvas.toJSON();
    const offsetX = workarea?.left || 0;
    const offsetY = workarea?.top || 0;

    // 将所有对象坐标减去 workarea 的偏移，归一化到 (0,0) 原点
    if (json.objects && Array.isArray(json.objects)) {
      json.objects = json.objects.map((obj: any) => {
        if (obj.id === 'workarea') {
          // workarea 自身归零
          return { ...obj, left: 0, top: 0 };
        }
        // 其他对象减去偏移量
        return {
          ...obj,
          left: (obj.left || 0) - offsetX,
          top: (obj.top || 0) - offsetY,
        };
      });
    }

    // clipPath 也归零
    if (json.clipPath) {
      json.clipPath = { ...json.clipPath, left: 0, top: 0 };
    }

    return { json, width: workarea?.width || 0, height: workarea?.height || 0 };
  }

  /**
   * 在 StaticCanvas 上恢复自定义的图片轮廓描边
   *
   * loadFromJSON 只恢复 fabric 原生属性，不会执行我们的 patchImageRender，
   * 所以需要遍历所有 image 对象，对带有 __strokeOptions 的图片重新打 patch。
   */
  private _restoreImageStrokes(staticCanvas: StaticCanvas): void {
    staticCanvas.getObjects().forEach(obj => {
      if (obj.type === 'image') {
        const img = obj as FabricImage;
        const opts = (img as any).__strokeOptions as ImageStrokeOptions | undefined;
        if (opts && opts.enabled) {
          patchImageRender(img, opts);
        }
      }
    });
    // 需要再渲染一次，让 patch 后的 _render 生效
    staticCanvas.renderAll();
  }

  // 导出base64
  async toDataURL(options?: ExportOptions): Promise<string | null> {
    const { json, width, height } = this.prepareExportJSON();
    const staticCanvas = new StaticCanvas(undefined);
    staticCanvas.setDimensions({ width, height });
    await staticCanvas.loadFromJSON(json);
    this._restoreImageStrokes(staticCanvas);
    const data = staticCanvas.toDataURL(options);
    staticCanvas.dispose();
    return data;
  }

  // 导出blob
  async toBlob(options?: ExportOptions): Promise<Blob | null> {
    const { json, width, height } = this.prepareExportJSON();
    const staticCanvas = new StaticCanvas(undefined);
    staticCanvas.setDimensions({ width, height });
    await staticCanvas.loadFromJSON(json);
    this._restoreImageStrokes(staticCanvas);
    const data = await staticCanvas.toBlob(options);
    staticCanvas.dispose();
    return data;
  }

  // 导出json
  toJSON = () => {
    return this.canvas.toJSON();
  };
  // 导出对象（跟toJSON一样的没有区别）
  toObject = () => {
    return this.canvas.toObject();
  };
}

export default RendererHandler;
