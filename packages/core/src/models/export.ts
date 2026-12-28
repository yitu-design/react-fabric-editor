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

/** direct：一次绘制整张；tiled：分条绘制后合成一张 PNG，不受单张画布上限影响 */
export type ExportStrategy = 'direct' | 'tiled';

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
  /** 实际采用的导出方式 */
  strategy: ExportStrategy;
  /** 能否稳妥导出；JPEG / WebP 超出单张画布预算时为 false */
  feasible: boolean;
  reason?: 'EXCEEDS_MAX_SIDE' | 'EXCEEDS_MAX_AREA';
  threshold: { maxSide: number; maxArea: number };
  /** 估算的导出内存峰值（字节），不含已加载的图片 */
  estimatedMemoryBytes: number;
  lowResolutionImages: LowResolutionImage[];
  /** 尚未加载、无法判断清晰度的图片 id（如只加载了预览图，导出时才加载 `originalSrc`） */
  unverifiedImages: string[];
}

export const DEFAULT_EXPORT_MAX_SIDE = 8000;
/** 桌面端默认安全像素面积（约 6400 万像素 ≈ 8000×8000，单张 RGBA 约 256MB） */
export const DEFAULT_EXPORT_MAX_AREA = 64_000_000;
/** 主流桌面浏览器都支持的单边上限；多数情况下先达到面积上限 */
export const DEFAULT_EXPORT_INSPECT_MAX_SIDE = 32767;
export const DEFAULT_MIN_IMAGE_DPI = 150;
/** 分条导出时每条的像素数，低于 iOS Safari 约 1677 万像素的画布上限 */
export const EXPORT_TILE_AREA = 8_000_000;
/** 超过 8191 时 Chrome 会改用另一种绘制方式，文字和斜边的抗锯齿略有不同 */
export const EXPORT_TILE_MAX_SIDE = 4096;

/** 分条导出时每条的高度 */
export const getExportBandHeight = (width: number): number => Math.min(EXPORT_TILE_MAX_SIDE, Math.max(1, Math.floor(EXPORT_TILE_AREA / width)));

/** 将物理长度换算为英寸 */
export function toInches(value: number, unit: PhysicalUnit, dpi: number): number {
  if (unit === 'in') return value;
  if (unit === 'cm') return value / 2.54;
  if (unit === 'mm') return value / 25.4;
  return dpi > 0 ? value / dpi : 0;
}

/**
 * 将页面尺寸 + 倍率或物理尺寸/DPI 统一换算为导出像素与倍率。
 * 目标尺寸与页面比例不同时，在目标范围内等比缩放，不拉伸也不裁切。
 */
export function resolveExportDimensions(
  page: Pick<DesignPage, 'width' | 'height'>,
  options: { multiplier?: number; size?: ExportPhysicalSize; dpi?: number } = {}
): ExportDimensions {
  if (options.size) {
    const { width, height, unit, dpi } = options.size;
    const safeDpi = Math.max(1, Number.isFinite(dpi) ? dpi : 72);
    const toPixels = (length: number) => toInches(length, unit, safeDpi) * safeDpi;
    const fitted = Math.min(toPixels(width) / page.width, toPixels(height) / page.height);
    const multiplier = Number.isFinite(fitted) && fitted > 0 ? fitted : 1;
    return {
      width: Math.max(1, Math.round(page.width * multiplier)),
      height: Math.max(1, Math.round(page.height * multiplier)),
      multiplier,
      dpi: safeDpi,
    };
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

/** 决定导出方式：预算内一次绘制；超出时 PNG 改为分条，其他格式没有可用的流式编码，只能尝试一次绘制 */
export function resolveExportStrategy(
  dims: Pick<ExportDimensions, 'width' | 'height'>,
  options: ExportBudget & { format?: 'png' | 'jpeg' | 'webp'; strategy?: ExportStrategy | 'auto' } = {}
): Pick<ExportInspection, 'strategy' | 'feasible' | 'reason' | 'threshold'> {
  const { format = 'png', strategy = 'auto' } = options;
  const threshold = { maxSide: options.maxSide ?? DEFAULT_EXPORT_INSPECT_MAX_SIDE, maxArea: options.maxArea ?? DEFAULT_EXPORT_MAX_AREA };
  if (strategy === 'tiled' && format !== 'png') throw new Error('分条导出仅支持 PNG');
  const reason: ExportInspection['reason'] =
    Math.max(dims.width, dims.height) > threshold.maxSide
      ? 'EXCEEDS_MAX_SIDE'
      : dims.width * dims.height > threshold.maxArea
        ? 'EXCEEDS_MAX_AREA'
        : undefined;
  if (strategy === 'tiled' || (strategy === 'auto' && reason && format === 'png')) return { strategy: 'tiled', feasible: true, threshold };
  return { strategy: 'direct', feasible: !reason, reason, threshold };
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
    format?: 'png' | 'jpeg' | 'webp';
    strategy?: ExportStrategy | 'auto';
    maxSide?: number;
    maxArea?: number;
    minImageDpi?: number;
    getImageSize?: (src: string) => { width: number; height: number } | null;
  } = {}
): ExportInspection {
  const dims = resolveExportDimensions(page, options);
  const plan = resolveExportStrategy(dims, options);

  const minImageDpi = options.minImageDpi ?? DEFAULT_MIN_IMAGE_DPI;
  const lowResolutionImages: LowResolutionImage[] = [];
  const unverifiedImages: string[] = [];

  if (options.getImageSize) {
    const scaleXRatio = page.width > 0 ? dims.width / page.width : dims.multiplier;
    const scaleYRatio = page.height > 0 ? dims.height / page.height : dims.multiplier;
    for (const { element, scaleX, scaleY } of collectVisibleImages(page.children)) {
      const targetWidth = Math.max(1, Math.round(element.width * scaleX * scaleXRatio));
      const targetHeight = Math.max(1, Math.round(element.height * scaleY * scaleYRatio));
      const natural = options.getImageSize(element.originalSrc || element.src);
      // 裁剪框以预览图像素记录，换算到原图需要两张图的尺寸
      const preview = element.crop && element.originalSrc ? options.getImageSize(element.src) : natural;
      if (!natural || !preview || !(natural.width > 0 && natural.height > 0)) {
        unverifiedImages.push(element.id);
        continue;
      }
      // 有裁剪时只有裁剪框内的像素可用
      const crop = element.crop && scaleCropForOriginal(element.crop, preview, natural);
      const sourceWidth = crop ? Math.min(natural.width, crop.width) : natural.width;
      const sourceHeight = crop ? Math.min(natural.height, crop.height) : natural.height;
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
    ...plan,
    // 分条时每条同时存在：画布、读出的像素、待压缩的数据
    estimatedMemoryBytes: plan.strategy === 'tiled' ? dims.width * Math.min(dims.height, getExportBandHeight(dims.width)) * 12 : dims.width * dims.height * 4,
    lowResolutionImages,
    unverifiedImages,
  };
}
