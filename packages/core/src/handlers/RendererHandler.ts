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

/**
 * 客户端导出可行性检测结果。
 *
 * - `feasible: true`  → 可在本机客户端导出
 * - `feasible: false` → 超出浏览器 canvas 能力，建议走服务端（云渲染）
 *
 * 注意：检测基于「画布像素 × multiplier」的估算，实际能否成功
 * 还受设计复杂度与设备内存影响，feasible=true 不等于一定成功。
 */
export interface ExportFeasibility {
  feasible: boolean;
  /** 预估导出宽（px） */
  exportWidth: number;
  /** 预估导出高（px） */
  exportHeight: number;
  /** 原因（feasible=false 时说明超出了哪个限制） */
  reason?: 'EXCEEDS_MAX_SIDE' | 'EXCEEDS_MAX_AREA';
  /** 本次检测使用的阈值 */
  threshold: { maxSide: number; maxArea: number };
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

  /**
   * 导出 SVG 字符串。
   *
   * SVG 与分辨率无关，不受浏览器 canvas 像素上限限制，
   * 适合大尺寸设计的矢量导出（字体 / 复杂滤镜在部分情况下可能有降级）。
   */
  toSVG(): string {
    const workarea = this.editor.workareaHandler.getWorkarea();
    const offsetX = workarea?.left || 0;
    const offsetY = workarea?.top || 0;
    const width = (workarea?.width as number) || 0;
    const height = (workarea?.height as number) || 0;

    return this.canvas.toSVG({
      viewBox: {
        x: offsetX,
        y: offsetY,
        width,
        height,
      },
      width: String(width),
      height: String(height),
    });
  }

  /**
   * 检测当前画布 + multiplier 组合能否在客户端导出。
   *
   * 返回 `ExportFeasibility`，UI 层据此决定是否引导服务端（云渲染）。
   *
   * @param multiplier 导出倍率，默认 1
   * @param options.maxSide 单边像素上限，默认 8000
   * @param options.maxArea 总面积上限，默认 67_108_864（8192²）
   */
  checkExportFeasibility(
    multiplier = 1,
    options?: { maxSide?: number; maxArea?: number }
  ): ExportFeasibility {
    const maxSide = options?.maxSide ?? 8000;
    const maxArea = options?.maxArea ?? 8000 * 8000;

    const workarea = this.editor.workareaHandler.getWorkarea();
    const exportWidth = Math.round((workarea?.width as number || 0) * multiplier);
    const exportHeight = Math.round((workarea?.height as number || 0) * multiplier);

    const threshold = { maxSide, maxArea };

    if (exportWidth > maxSide || exportHeight > maxSide) {
      return { feasible: false, exportWidth, exportHeight, reason: 'EXCEEDS_MAX_SIDE', threshold };
    }
    if (exportWidth * exportHeight > maxArea) {
      return { feasible: false, exportWidth, exportHeight, reason: 'EXCEEDS_MAX_AREA', threshold };
    }
    return { feasible: true, exportWidth, exportHeight, threshold };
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
