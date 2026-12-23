/**
 * 图片描边处理
 * 对于透明图片，需要进行描边处理，将图片的边缘进行描边，然后将描边后的图片进行保存
 *
 * 原理：
 * 1. 读取图片像素的 alpha 通道，建立二值化蒙版
 * 2. 使用膨胀算法（Dilation）将蒙版向外扩展 strokeWidth 像素
 * 3. 扩展蒙版 - 原始蒙版 = 轮廓描边区域
 * 4. 将描边颜色填充到描边区域，生成描边图像
 * 5. 重写 FabricImage 的 _render 方法，在渲染原图之前先渲染描边图层
 */
import { FabricImage, ActiveSelection, FabricObject } from 'fabric';
import Base from './Base';
import { HandlersOptions } from '../common';
import { colord, AnyColor } from 'colord';

/** 描边配置参数 */
export interface ImageStrokeOptions {
  /** 是否启用轮廓描边 */
  enabled: boolean;
  /** 描边颜色 */
  color: string;
  /** 描边宽度（像素） */
  width: number;
  /** alpha 阈值，0-255，大于此值的像素被认为是不透明的 */
  alphaThreshold?: number;
  /** 描边位置，缺省 outside，与旧版轮廓描边一致 */
  align?: 'inside' | 'center' | 'outside';
}

/** 默认描边配置 */
const DEFAULT_STROKE_OPTIONS: ImageStrokeOptions = {
  enabled: false,
  color: 'rgba(0, 0, 0, 1)',
  width: 6,
  alphaThreshold: 10,
};

/**
 * 用于缓存描边图像的 WeakMap
 * key: FabricImage 实例
 * value: { canvas, options } 缓存描边的 offscreen canvas 及对应参数
 */
const strokeCacheMap = new WeakMap<
  FabricImage,
  {
    canvas: HTMLCanvasElement;
    optionsKey: string; // 用于判断缓存是否失效
  }
>();

/**
 * 解析颜色字符串为 RGBA 值
 */
function parseColor(color: string): { r: number; g: number; b: number; a: number } {
  const c = colord(color as AnyColor);
  const rgba = c.toRgb();
  return { r: rgba.r, g: rgba.g, b: rgba.b, a: Math.round(rgba.a * 255) };
}

/**
 * 从 FabricImage 获取图片的原始像素数据
 */
function getImagePixelData(image: FabricImage): ImageData | null {
  const element = image.getElement() as HTMLImageElement | HTMLCanvasElement;
  if (!element) return null;

  let width: number;
  let height: number;

  if (element instanceof HTMLImageElement) {
    width = element.naturalWidth || element.width;
    height = element.naturalHeight || element.height;
  } else {
    width = element.width;
    height = element.height;
  }

  if (width === 0 || height === 0) return null;

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = width;
  tempCanvas.height = height;
  const ctx = tempCanvas.getContext('2d')!;
  ctx.drawImage(element, 0, 0, width, height);

  return ctx.getImageData(0, 0, width, height);
}

/**
 * 膨胀算法（圆形结构元素）
 * 将蒙版向外扩展 radius 像素
 *
 * 使用距离场（Distance Transform）的方式来高效实现：
 * 1. 对蒙版取反（透明区域为前景）
 * 2. 计算曼哈顿距离场
 * 3. 距离 <= radius 的像素都标记为膨胀区域
 */
function dilateMask(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  const dilated = new Uint8Array(width * height);

  // 使用欧几里得距离的近似方案：遍历圆形区域
  // 预计算圆形结构元素的偏移量
  const offsets: { dx: number; dy: number }[] = [];
  const r2 = radius * radius;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy <= r2) {
        offsets.push({ dx, dy });
      }
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (mask[idx] === 1) {
        // 已经是不透明的，直接标记
        dilated[idx] = 1;
        continue;
      }
      // 检查该点是否在任何不透明像素的 radius 范围内
      let found = false;
      for (const { dx, dy } of offsets) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          if (mask[ny * width + nx] === 1) {
            found = true;
            break;
          }
        }
      }
      if (found) {
        dilated[idx] = 1;
      }
    }
  }

  return dilated;
}

/**
 * 优化版膨胀算法 - 使用距离变换（EDT近似）
 * 对于大 radius 场景性能更好
 */
function dilateMaskFast(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  // 使用二维距离变换（两遍扫描的曼哈顿距离近似方案）
  // 然后转换为欧几里得距离的近似
  const INF = width + height;
  const dist = new Float32Array(width * height);

  // 初始化距离场：不透明像素距离为0，透明像素距离为无穷大
  for (let i = 0; i < width * height; i++) {
    dist[i] = mask[i] === 1 ? 0 : INF;
  }

  // 前向扫描（上->下，左->右）
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (x > 0) dist[idx] = Math.min(dist[idx], dist[idx - 1] + 1);
      if (y > 0) dist[idx] = Math.min(dist[idx], dist[(y - 1) * width + x] + 1);
    }
  }

  // 后向扫描（下->上，右->左）
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const idx = y * width + x;
      if (x < width - 1) dist[idx] = Math.min(dist[idx], dist[idx + 1] + 1);
      if (y < height - 1) dist[idx] = Math.min(dist[idx], dist[(y + 1) * width + x] + 1);
    }
  }

  // 用切比雪夫距离做更精确的近似
  // 再做对角线扫描
  // 前向对角
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (x > 0 && y > 0) dist[idx] = Math.min(dist[idx], dist[(y - 1) * width + (x - 1)] + 1.414);
      if (x < width - 1 && y > 0) dist[idx] = Math.min(dist[idx], dist[(y - 1) * width + (x + 1)] + 1.414);
    }
  }
  // 后向对角
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const idx = y * width + x;
      if (x > 0 && y < height - 1) dist[idx] = Math.min(dist[idx], dist[(y + 1) * width + (x - 1)] + 1.414);
      if (x < width - 1 && y < height - 1) dist[idx] = Math.min(dist[idx], dist[(y + 1) * width + (x + 1)] + 1.414);
    }
  }

  // 根据距离场生成膨胀蒙版
  const dilated = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    dilated[i] = dist[i] <= radius ? 1 : 0;
  }

  return dilated;
}

function dilateBy(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  if (radius <= 0) return mask;
  return radius <= 10 ? dilateMask(mask, width, height, radius) : dilateMaskFast(mask, width, height, radius);
}

/** 腐蚀：不透明区域向内收缩 radius 像素 */
function erodeMask(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  if (radius <= 0) return mask;
  const inverted = new Uint8Array(mask.length);
  for (let i = 0; i < mask.length; i++) inverted[i] = mask[i] ? 0 : 1;
  const dilated = dilateBy(inverted, width, height, radius);
  const eroded = new Uint8Array(mask.length);
  for (let i = 0; i < mask.length; i++) eroded[i] = mask[i] && !dilated[i] ? 1 : 0;
  return eroded;
}

/**
 * 生成轮廓描边的 Canvas
 *
 * @param imageData 原始图片像素数据
 * @param strokeWidth 描边宽度
 * @param strokeColor 描边颜色
 * @param alphaThreshold alpha 阈值
 * @returns 描边的 offscreen canvas
 */
function generateStrokeCanvas(
  imageData: ImageData,
  strokeWidth: number,
  strokeColor: string,
  alphaThreshold: number,
  align: 'inside' | 'center' | 'outside' = 'outside'
): HTMLCanvasElement {
  const { width, height } = imageData;

  // 描边需要扩展画布
  const padding = strokeWidth;
  const expandedWidth = width + padding * 2;
  const expandedHeight = height + padding * 2;

  // 1. 提取 alpha 蒙版（在扩展画布上）
  const expandedMask = new Uint8Array(expandedWidth * expandedHeight);
  const { data } = imageData;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcIdx = y * width + x;
      const dstIdx = (y + padding) * expandedWidth + (x + padding);
      expandedMask[dstIdx] = data[srcIdx * 4 + 3] > alphaThreshold ? 1 : 0;
    }
  }

  const strokeMask = new Uint8Array(expandedWidth * expandedHeight);
  if (align === 'inside') {
    const eroded = erodeMask(expandedMask, expandedWidth, expandedHeight, strokeWidth);
    for (let i = 0; i < expandedWidth * expandedHeight; i++) {
      strokeMask[i] = expandedMask[i] === 1 && eroded[i] === 0 ? 1 : 0;
    }
  } else if (align === 'center') {
    const radius = Math.max(1, Math.round(strokeWidth / 2));
    const dilated = dilateBy(expandedMask, expandedWidth, expandedHeight, radius);
    const eroded = erodeMask(expandedMask, expandedWidth, expandedHeight, radius);
    for (let i = 0; i < expandedWidth * expandedHeight; i++) {
      strokeMask[i] = dilated[i] === 1 && eroded[i] === 0 ? 1 : 0;
    }
  } else {
    const dilated = dilateBy(expandedMask, expandedWidth, expandedHeight, strokeWidth);
    for (let i = 0; i < expandedWidth * expandedHeight; i++) {
      strokeMask[i] = dilated[i] === 1 && expandedMask[i] === 0 ? 1 : 0;
    }
  }

  // 4. 生成描边 canvas
  const strokeCanvas = document.createElement('canvas');
  strokeCanvas.width = expandedWidth;
  strokeCanvas.height = expandedHeight;
  const ctx = strokeCanvas.getContext('2d')!;
  const outputData = ctx.createImageData(expandedWidth, expandedHeight);
  const { r, g, b, a } = parseColor(strokeColor);

  for (let i = 0; i < expandedWidth * expandedHeight; i++) {
    if (strokeMask[i] === 1) {
      outputData.data[i * 4] = r;
      outputData.data[i * 4 + 1] = g;
      outputData.data[i * 4 + 2] = b;
      outputData.data[i * 4 + 3] = a;
    }
  }

  ctx.putImageData(outputData, 0, 0);
  return strokeCanvas;
}

/**
 * 生成缓存 key，用于判断缓存是否失效
 */
function getCacheKey(options: ImageStrokeOptions): string {
  return `${options.color}_${options.width}_${options.alphaThreshold}_${options.align ?? 'outside'}`;
}

// 存储原始 _render 方法的引用
const originalRenderMap = new WeakMap<FabricImage, Function>();

/**
 * 给 FabricImage 打补丁，实现轮廓描边渲染
 *
 * 注意：我们**不会**设置 fabric 原生的 stroke / strokeWidth 属性，
 * 所以 fabric 不会绘制原生矩形描边，也不会影响 bounding box / 控制器位置。
 * 描边配置仅存储在 __strokeOptions 中，UI 层直接从该属性读取。
 *
 * 此函数同时被 ImageStrokeHandler 和 RendererHandler（导出时恢复描边）使用。
 */
export function patchImageRender(image: FabricImage, options: ImageStrokeOptions): void {
  if (!options.enabled) {
    // 如果禁用描边，恢复原始 _render
    restoreImageRender(image);
    return;
  }

  const cacheKey = getCacheKey(options);
  const existing = strokeCacheMap.get(image);

  // 如果缓存存在且参数没变，不需要重新生成
  if (existing && existing.optionsKey === cacheKey && originalRenderMap.has(image)) {
    return;
  }

  // 获取图片像素数据
  const imageData = getImagePixelData(image);
  if (!imageData) return;

  // 生成描边 canvas
  const align = options.align ?? 'outside';
  const strokeCanvas = generateStrokeCanvas(imageData, options.width, options.color, options.alphaThreshold ?? 10, align);

  // 缓存描边 canvas
  strokeCacheMap.set(image, {
    canvas: strokeCanvas,
    optionsKey: cacheKey,
  });

  // 保存原始 _render 方法（只保存一次）
  if (!originalRenderMap.has(image)) {
    originalRenderMap.set(image, image._render.bind(image));
  }
  const originalRender = originalRenderMap.get(image)!;

  // 外部描边画在原图下面；内部和居中描边画在原图上面，否则会被图片盖住
  image._render = function (ctx: CanvasRenderingContext2D) {
    const cache = strokeCacheMap.get(image);
    const drawStroke = () => {
      if (!cache) return;
      const padding = options.width;
      const w = this.width;
      const h = this.height;
      ctx.drawImage(
        cache.canvas,
        0,
        0,
        cache.canvas.width,
        cache.canvas.height,
        -w / 2 - padding,
        -h / 2 - padding,
        w + padding * 2,
        h + padding * 2
      );
    };
    if (align === 'outside') drawStroke();
    originalRender.call(this, ctx);
    if (align !== 'outside') drawStroke();
  };

  // 设置 dirty 以触发重新渲染
  image.dirty = true;
}

/**
 * 恢复 FabricImage 的原始渲染方法
 */
function restoreImageRender(image: FabricImage): void {
  const originalRender = originalRenderMap.get(image);
  if (originalRender) {
    image._render = originalRender as any;
    originalRenderMap.delete(image);
    strokeCacheMap.delete(image);
    image.dirty = true;
  }
}

/**
 * 图片描边处理器
 *
 * 用法示例：
 * ```ts
 * // 给当前选中的图片添加轮廓描边
 * editor.imageStrokeHandler.applyStroke({
 *   enabled: true,
 *   color: 'rgba(0, 0, 0, 1)',
 *   width: 6,
 * });
 *
 * // 移除描边
 * editor.imageStrokeHandler.removeStroke();
 *
 * // 更新描边颜色
 * editor.imageStrokeHandler.updateStrokeColor('red');
 *
 * // 更新描边宽度
 * editor.imageStrokeHandler.updateStrokeWidth(10);
 * ```
 */
class ImageStrokeHandler extends Base {
  /** 自动模式是否启用 */
  private _autoMode = false;
  /** 自动模式的默认描边配置 */
  private _autoOptions: ImageStrokeOptions = { ...DEFAULT_STROKE_OPTIONS };
  /** 事件监听器引用（用于销毁时解绑） */
  private _onObjectAdded: ((e: { target: FabricObject }) => void) | null = null;

  constructor(props: HandlersOptions) {
    super(props);
  }

  // ============================================================
  //  自动模式 API
  // ============================================================

  /**
   * 启用自动描边模式
   *
   * 启用后：
   * 1. 所有**新添加**到画布的 Image 对象，如果带有 stroke/strokeWidth，
   *    会自动转换为轮廓描边（同时清除 fabric 原生矩形描边）。
   * 2. 如果 Image 没有 stroke 但 autoOptions 里 enabled=true，也会自动应用。
   * 3. 已存在于画布上的 Image 会被立即扫描并应用。
   *
   * @param options 默认的描边配置（可选），后续新增图片都用这个配置
   *
   * @example
   * ```ts
   * // 最简单的用法：启用自动模式，所有图片自动按轮廓描边
   * editor.imageStrokeHandler.enableAutoMode();
   *
   * // 自定义默认描边颜色和宽度
   * editor.imageStrokeHandler.enableAutoMode({
   *   color: 'red',
   *   width: 4,
   * });
   * ```
   */
  enableAutoMode(options: Partial<ImageStrokeOptions> = {}): void {
    this._autoMode = true;
    this._autoOptions = {
      ...DEFAULT_STROKE_OPTIONS,
      ...options,
      enabled: true,
    };

    // 监听 object:added 事件
    if (!this._onObjectAdded) {
      this._onObjectAdded = (e: { target: FabricObject }) => {
        this._handleObjectAdded(e.target);
      };
      this.canvas.on('object:added', this._onObjectAdded);
    }

    // 立即扫描画布上现有的所有图片
    this._applyToAllImages();
  }

  /**
   * 关闭自动描边模式
   *
   * 关闭后：
   * - 不再自动处理新添加的图片
   * - 已经应用了轮廓描边的图片**不会**被移除（如需移除请调用 removeAllStrokes）
   */
  disableAutoMode(): void {
    this._autoMode = false;
    if (this._onObjectAdded) {
      this.canvas.off('object:added', this._onObjectAdded);
      this._onObjectAdded = null;
    }
  }

  /**
   * 查询自动模式是否已启用
   */
  get isAutoMode(): boolean {
    return this._autoMode;
  }

  /**
   * 获取自动模式的默认配置
   */
  get autoOptions(): ImageStrokeOptions {
    return { ...this._autoOptions };
  }

  // ============================================================
  //  手动 API（保持不变）
  // ============================================================

  /**
   * 给指定图片应用轮廓描边
   *
   * 描边配置仅存储在 `__strokeOptions` 中，不会设置 fabric 原生的 `stroke` / `strokeWidth`，
   * 避免影响 bounding box 和控制器位置。UI 层应从 `__strokeOptions` 读取状态。
   *
   * @param options 描边配置
   * @param targetImage 目标图片，不传则使用当前选中的图片
   */
  applyStroke(options: Partial<ImageStrokeOptions> = {}, targetImage?: FabricImage): void {
    const mergedOptions: ImageStrokeOptions = {
      ...DEFAULT_STROKE_OPTIONS,
      ...options,
      enabled: true,
    };

    const processImage = (img: FabricImage) => {
      this._applyStrokeToImage(img, mergedOptions);
    };

    if (targetImage) {
      processImage(targetImage);
    } else {
      this._forEachSelectedImage(processImage);
    }

    this.canvas.requestRenderAll();
    this.editor.historyHandler.saveDebounced('update');
  }

  /**
   * 移除指定图片的轮廓描边
   *
   * 注意：不会删除 `__strokeOptions`，而是将其 `enabled` 设为 `false`。
   * 这样状态可以被正确序列化到 JSON，恢复时不会被 autoMode 重新覆盖。
   *
   * @param targetImage 目标图片，不传则使用当前选中的图片
   */
  removeStroke(targetImage?: FabricImage): void {
    const processImage = (img: FabricImage) => {
      const existing = (img as any).__strokeOptions as ImageStrokeOptions | undefined;
      // 保留配置但标记为 disabled，这样序列化后恢复时可以正确识别用户已主动关闭
      (img as any).__strokeOptions = {
        ...(existing || DEFAULT_STROKE_OPTIONS),
        enabled: false,
      };
      img.set({ stroke: undefined as any, strokeWidth: 0 });
      restoreImageRender(img);
    };

    if (targetImage) {
      processImage(targetImage);
    } else {
      this._forEachSelectedImage(processImage);
    }

    this.canvas.requestRenderAll();
    this.editor.historyHandler.saveDebounced('update');
  }

  /**
   * 移除画布上所有图片的轮廓描边
   *
   * 同 removeStroke，保留 `__strokeOptions` 但标记为 `enabled: false`。
   */
  removeAllStrokes(): void {
    this.canvas.getObjects().forEach(obj => {
      if (obj.type === 'image') {
        const img = obj as FabricImage;
        const existing = (img as any).__strokeOptions as ImageStrokeOptions | undefined;
        (img as any).__strokeOptions = {
          ...(existing || DEFAULT_STROKE_OPTIONS),
          enabled: false,
        };
        img.set({ stroke: undefined as any, strokeWidth: 0 });
        restoreImageRender(img);
      }
    });
    this.canvas.requestRenderAll();
  }

  /**
   * 更新描边颜色
   * @param color 新颜色
   * @param targetImage 目标图片，不传则使用当前选中的图片
   */
  updateStrokeColor(color: string, targetImage?: FabricImage): void {
    const processImage = (img: FabricImage) => {
      const opts = this.getStrokeOptions(img);
      if (opts && opts.enabled) {
        const newOpts = { ...opts, color };
        (img as any).__strokeOptions = newOpts;
        // 清除缓存以触发重新生成
        strokeCacheMap.delete(img);
        patchImageRender(img, newOpts);
      }
    };

    if (targetImage) {
      processImage(targetImage);
    } else {
      this._forEachSelectedImage(processImage);
    }

    this.canvas.requestRenderAll();
    this.editor.historyHandler.saveDebounced('update');
  }

  /**
   * 更新描边宽度
   * @param width 新宽度
   * @param targetImage 目标图片，不传则使用当前选中的图片
   */
  updateStrokeWidth(width: number, targetImage?: FabricImage): void {
    const processImage = (img: FabricImage) => {
      const opts = this.getStrokeOptions(img);
      if (opts && opts.enabled) {
        const newOpts = { ...opts, width };
        (img as any).__strokeOptions = newOpts;
        // 清除缓存以触发重新生成
        strokeCacheMap.delete(img);
        patchImageRender(img, newOpts);
      }
    };

    if (targetImage) {
      processImage(targetImage);
    } else {
      this._forEachSelectedImage(processImage);
    }

    this.canvas.requestRenderAll();
    this.editor.historyHandler.saveDebounced('update');
  }

  /**
   * 获取图片当前的描边配置
   * @param targetImage 目标图片，不传则使用当前选中的图片
   */
  getStrokeOptions(targetImage?: FabricImage): ImageStrokeOptions | null {
    const img = targetImage || (this.canvas.getActiveObject() as FabricImage);
    if (img && img.type === 'image') {
      const opts = (img as any).__strokeOptions;
      return opts ? { ...opts } : null;
    }
    return null;
  }

  /**
   * 检查图片是否已经应用了轮廓描边
   * @param targetImage 目标图片，不传则使用当前选中的图片
   */
  hasStroke(targetImage?: FabricImage): boolean {
    const opts = this.getStrokeOptions(targetImage);
    return opts !== null && opts.enabled;
  }

  /**
   * 恢复已保存的描边状态（用于从 JSON 恢复场景时）
   * 在 sceneHandler.importFromJSON 之后调用
   *
   * 如果启用了 autoMode，会自动对所有图片（含有 stroke 或 __strokeOptions 的）应用轮廓描边
   */
  restoreStrokesFromCanvas(): void {
    const objects = this.canvas.getObjects();
    objects.forEach(obj => {
      if (obj.type === 'image') {
        const img = obj as FabricImage;
        const opts = (img as any).__strokeOptions as ImageStrokeOptions | undefined;

        if (opts && opts.enabled) {
          // 有保存的 __strokeOptions，直接恢复
          const element = img.getElement();
          if (element) {
            patchImageRender(img, opts);
          }
        } else if (this._autoMode) {
          // 自动模式下，即使没有 __strokeOptions，也尝试从 stroke 属性转换
          this._handleObjectAdded(img);
        }
      }
    });
    this.canvas.requestRenderAll();
  }

  // ============================================================
  //  内部方法
  // ============================================================

  /**
   * 当 object:added 事件触发时处理新加入的图片
   */
  private _handleObjectAdded(obj: FabricObject): void {
    if (!this._autoMode) return;
    if (obj.type !== 'image') return;

    const img = obj as FabricImage;

    // 如果已经有 __strokeOptions 且已经 patch 过，跳过
    if ((img as any).__strokeOptions && originalRenderMap.has(img)) return;

    // 确定描边配置
    let strokeOptions: ImageStrokeOptions;

    const savedOpts = (img as any).__strokeOptions as ImageStrokeOptions | undefined;

    if (savedOpts) {
      // 来自 JSON 恢复的，已有保存的配置（浅拷贝，避免只读引用）
      // 如果用户之前明确关闭了描边（enabled: false），尊重用户选择，不再强制覆盖
      strokeOptions = { ...savedOpts };
    } else {
      // 没有 __strokeOptions 的图片，检查原始 fabric stroke 属性
      // 判断条件：stroke 必须有值（非 null/undefined/空字符串）且 strokeWidth > 0 才算有描边
      const hasOriginalStroke = !!img.stroke && !!img.strokeWidth && img.strokeWidth > 0;

      if (hasOriginalStroke) {
        // 将 fabric 原生 stroke 转换为轮廓描边
        strokeOptions = {
          enabled: true,
          color: typeof img.stroke === 'string' ? img.stroke : this._autoOptions.color,
          width: img.strokeWidth!,
          alphaThreshold: this._autoOptions.alphaThreshold,
        };
      } else {
        // 没有有效的原生 stroke（stroke: null 或 strokeWidth: 0 等），不初始化描边
        // 这些图片保持原样，用户可以后续手动通过 UI 添加描边
        return;
      }
    }

    if (!strokeOptions.enabled) return;

    // 图片可能还没完全加载（尤其是通过 loadFromJSON 加载的跨域图片）
    // 使用 requestAnimationFrame + 延迟确保图片元素已就绪
    const tryApply = () => {
      const element = img.getElement();
      if (element && (element as HTMLImageElement).complete !== false) {
        this._applyStrokeToImage(img, strokeOptions);
        this.canvas.requestRenderAll();
      } else {
        // 图片还没加载完，等待
        setTimeout(tryApply, 50);
      }
    };

    // 用 rAF 延迟一帧，确保 fabric 添加流程完成
    requestAnimationFrame(tryApply);
  }

  /**
   * 给单张图片应用轮廓描边（内部方法，不触发 history 和 renderAll）
   *
   * 描边配置仅存储在 __strokeOptions 中，UI 层直接从该属性读取。
   * 不会设置 fabric 原生的 stroke / strokeWidth，避免影响 bounding box 和控制器位置。
   */
  private _applyStrokeToImage(img: FabricImage, options: ImageStrokeOptions): void {
    // 将描边配置存储在图片对象上，方便序列化和恢复（浅拷贝，避免只读引用）
    (img as any).__strokeOptions = { ...options };

    // 清除 fabric 原生的矩形描边，避免影响 bounding box
    img.set({
      stroke: undefined as any,
      strokeWidth: 0,
    });

    patchImageRender(img, options);
  }

  /**
   * 扫描画布上所有现有图片并应用轮廓描边
   */
  private _applyToAllImages(): void {
    this.canvas.getObjects().forEach(obj => {
      if (obj.type === 'image') {
        this._handleObjectAdded(obj);
      }
    });
  }

  /**
   * 遍历当前选中的所有图片并执行回调
   */
  private _forEachSelectedImage(callback: (img: FabricImage) => void): void {
    const activeObject = this.canvas.getActiveObject();
    if (!activeObject) return;

    if (activeObject instanceof ActiveSelection) {
      const objects = activeObject.getObjects();
      objects.forEach(obj => {
        if (obj.type === 'image') {
          callback(obj as FabricImage);
        }
      });
    } else if (activeObject.type === 'image') {
      callback(activeObject as FabricImage);
    }
  }
}

export default ImageStrokeHandler;
