/**
 * 导出尺寸换算、预算检测与清晰度诊断（纯函数，无渲染引擎依赖）。
 */
import type { DesignElement, DesignPage, ImageCrop, ImageElement } from './schema';

export type PhysicalUnit = 'px' | 'cm' | 'mm' | 'in';

export interface ExportPhysicalSize {
  width: number;
  height: number;
  unit: PhysicalUnit;
  dpi: number;
}

export interface ExportBudget {
  maxSide?: number;
  maxArea?: number;
}

export interface ExportDimensions {
  width: number;
  height: number;
  multiplier: number;
  dpi: number;
}

export interface LowResolutionImage {
  id: string;
  name?: string;
  effectiveDpi: number;
  sourceWidth: number;
  sourceHeight: number;
  targetWidth: number;
  targetHeight: number;
}

export interface ExportInspection {
  width: number;
  height: number;
  multiplier: number;
  dpi: number;
  feasible: boolean;
  reason?: 'EXCEEDS_MAX_SIDE' | 'EXCEEDS_MAX_AREA';
  threshold: { maxSide: number; maxArea: number };
  /** 估算的 RGBA 原始位图内存占用（字节） */
  estimatedMemoryBytes: number;
  lowResolutionImages: LowResolutionImage[];
}

export const DEFAULT_EXPORT_MAX_SIDE = 8000;
/** 桌面端默认安全像素面积（约 6400 万像素 ≈ 8000×8000，单张 RGBA 约 256MB） */
export const DEFAULT_EXPORT_MAX_AREA = 64_000_000;
export const DEFAULT_MIN_IMAGE_DPI = 150;

/** 将物理长度换算为英寸 */
export function toInches(value: number, unit: PhysicalUnit, dpi: number): number {
  if (unit === 'in') return value;
  if (unit === 'cm') return value / 2.54;
  if (unit === 'mm') return value / 25.4;
  return dpi > 0 ? value / dpi : 0;
}

/** 将页面尺寸 + 倍率或物理尺寸/DPI 统一换算为导出像素与倍率 */
export function resolveExportDimensions(
  page: Pick<DesignPage, 'width' | 'height'>,
  options: { multiplier?: number; size?: ExportPhysicalSize; dpi?: number } = {}
): ExportDimensions {
  if (options.size) {
    const { width, height, unit, dpi } = options.size;
    const safeDpi = Math.max(1, Number.isFinite(dpi) ? dpi : 72);
    const exportWidth = Math.max(1, Math.round(unit === 'px' ? width : toInches(width, unit, safeDpi) * safeDpi));
    const exportHeight = Math.max(1, Math.round(unit === 'px' ? height : toInches(height, unit, safeDpi) * safeDpi));
    const multiplier = page.width > 0 ? exportWidth / page.width : 1;
    return { width: exportWidth, height: exportHeight, multiplier, dpi: safeDpi };
  }
  const multiplier = options.multiplier && options.multiplier > 0 ? options.multiplier : 1;
  const dpi = Math.max(1, Number.isFinite(options.dpi) ? options.dpi! : 72);
  return {
    width: Math.max(1, Math.round(page.width * multiplier)),
    height: Math.max(1, Math.round(page.height * multiplier)),
    multiplier,
    dpi,
  };
}

/** 预览图替换为原图时，按尺寸比例换算裁剪框 */
export function scaleCropForOriginal(
  crop: ImageCrop,
  previewSize: { width: number; height: number },
  originalSize: { width: number; height: number }
): ImageCrop {
  if (!(previewSize.width > 0 && previewSize.height > 0 && originalSize.width > 0 && originalSize.height > 0)) {
    return { ...crop };
  }
  const sx = originalSize.width / previewSize.width;
  const sy = originalSize.height / previewSize.height;
  return {
    x: Math.round(crop.x * sx),
    y: Math.round(crop.y * sy),
    width: Math.max(1, Math.round(crop.width * sx)),
    height: Math.max(1, Math.round(crop.height * sy)),
  };
}

function collectVisibleImages(
  elements: readonly DesignElement[],
  parentScaleX = 1,
  parentScaleY = 1
): Array<{ element: ImageElement; scaleX: number; scaleY: number }> {
  const result: Array<{ element: ImageElement; scaleX: number; scaleY: number }> = [];
  for (const el of elements) {
    if (!el.visible) continue;
    if (el.type === 'group') {
      result.push(...collectVisibleImages(el.children, parentScaleX * Math.abs(el.scaleX), parentScaleY * Math.abs(el.scaleY)));
    } else if (el.type === 'image') {
      result.push({ element: el, scaleX: parentScaleX * Math.abs(el.scaleX), scaleY: parentScaleY * Math.abs(el.scaleY) });
    }
  }
  return result;
}

/**
 * 导出前诊断：计算最终像素、内存估算、预算可行性，以及分辨率不足的图片列表。
 * `getImageSize` 由调用方或渲染器提供（例如从已加载的图片缓存读取自然尺寸）。
 */
export function inspectPageExport(
  page: DesignPage,
  options: {
    multiplier?: number;
    size?: ExportPhysicalSize;
    dpi?: number;
    maxSide?: number;
    maxArea?: number;
    minImageDpi?: number;
    getImageSize?: (src: string) => { width: number; height: number } | null;
  } = {}
): ExportInspection {
  const dims = resolveExportDimensions(page, options);
  const maxSide = options.maxSide ?? 16384;
  const maxArea = options.maxArea ?? DEFAULT_EXPORT_MAX_AREA;
  const threshold = { maxSide, maxArea };

  let feasible = true;
  let reason: ExportInspection['reason'];
  if (dims.width > maxSide || dims.height > maxSide) {
    feasible = false;
    reason = 'EXCEEDS_MAX_SIDE';
  } else if (dims.width * dims.height > maxArea) {
    feasible = false;
    reason = 'EXCEEDS_MAX_AREA';
  }

  const minImageDpi = options.minImageDpi ?? DEFAULT_MIN_IMAGE_DPI;
  const lowResolutionImages: LowResolutionImage[] = [];

  if (options.getImageSize) {
    const scaleXRatio = page.width > 0 ? dims.width / page.width : dims.multiplier;
    const scaleYRatio = page.height > 0 ? dims.height / page.height : dims.multiplier;
    for (const { element, scaleX, scaleY } of collectVisibleImages(page.children)) {
      const targetWidth = Math.max(1, Math.round(element.width * scaleX * scaleXRatio));
      const targetHeight = Math.max(1, Math.round(element.height * scaleY * scaleYRatio));
      const natural = options.getImageSize(element.originalSrc || element.src) ?? options.getImageSize(element.src);
      if (!natural || !(natural.width > 0 && natural.height > 0)) continue;

      // 若有裁剪，可用像素为裁剪框内的源图像素（若使用原图且仅有预览图尺寸，按自然尺寸估算）
      const sourceWidth = element.crop && !element.originalSrc ? Math.min(natural.width, element.crop.width) : natural.width;
      const sourceHeight = element.crop && !element.originalSrc ? Math.min(natural.height, element.crop.height) : natural.height;
      const effectiveDpi = Math.round(Math.min((sourceWidth / targetWidth) * dims.dpi, (sourceHeight / targetHeight) * dims.dpi));

      if (effectiveDpi < minImageDpi) {
        lowResolutionImages.push({
          id: element.id,
          name: element.name,
          effectiveDpi,
          sourceWidth,
          sourceHeight,
          targetWidth,
          targetHeight,
        });
      }
    }
  }

  return {
    width: dims.width,
    height: dims.height,
    multiplier: dims.multiplier,
    dpi: dims.dpi,
    feasible,
    reason,
    threshold,
    estimatedMemoryBytes: dims.width * dims.height * 4,
    lowResolutionImages,
  };
}
