import {
  ActiveSelection,
  Canvas,
  Ellipse,
  FabricImage,
  Gradient,
  Group,
  LayoutManager,
  Path,
  Pattern,
  Polygon,
  Rect,
  Shadow,
  StaticCanvas,
  Textbox,
  cache,
  util,
  type FabricObject,
  type TMat2D,
} from 'fabric';
import { resolveExportDimensions, resolveExportStrategy, scaleCropForOriginal } from '../../models/export';
import { embedDpi } from '../../models/image-dpi';
import { collectFontFamilies, parseFontFamilies } from '../../models/fonts';
import { resizeFromTopLeft, roundGeometry } from '../../models/geometry';
import { gradientToFabricOptions, normalizePaint, paintHasAlpha } from '../../models/paint';
import { getPolygonPoints, getStarPoints } from '../../models/shapes';
import { foldTextScale, fromFabricTextStyles, toFabricTextStyles, type TextEditingState } from '../../models/text';
import type { FontResource, Paint } from '../../models/schema';
import {
  GEOMETRY_EPSILON,
  normalizeAngle,
  resolveStrokeAlign,
  type DesignElement,
  type DesignPage,
  type GroupElement,
  type ImageElement,
  type ShapeElement,
  type TextElement,
  type TextStyleRange,
} from '../../models/schema';
import { getFontFaceCss, getFontQueries, isFontReady, loadFontFace, registerFontFaces } from '../font-registry';
import { assertCanvasSize, exportTiledPng, prepareForExport, renderRegion } from './export-canvas';
import { createFabricFilters } from './image-filters';
import { bindMaskedImageStroke, createImageClipPath, hasImageCornerRadius } from './image-mask';
import { bindStrokeAlign, bindStrokeGeometryBox, setObjectStrokeAlign } from './stroke-align';
import { patchImageRender } from '../../handlers/ImageStrokeHandler';
import { LineObject } from './line-object';
import { PARAM_ACTION } from './param-control';
import type { ChangeSet, ExportImageOptions, ExportOptions, ExportSvgOptions, Renderer, RendererCapabilities, RendererInput, TransformUpdate, Viewport } from '../types';

export interface FabricRendererOptions {
  width?: number;
  height?: number;
}

/** 组的尺寸与子元素位置完全由文档模型决定，不使用 Fabric 的自动布局 */
class ModelLayoutManager extends LayoutManager {
  performLayout() {}
}

const idOf = (obj: FabricObject | undefined): string | undefined => (obj as any)?.__ydesignId;

/** 模型 Paint -> Fabric 填充（纯色字符串或 Gradient 实例）；仅供渲染层使用 */
function toFabricFill(paint: Paint, fallback: string): string | Gradient<string, any> {
  const normalized = normalizePaint(paint, fallback);
  if (typeof normalized === 'string') return normalized;
  const gradient = new Gradient<string, any>(gradientToFabricOptions(normalized) as any);
  gradientPaints.set(gradient, normalized);
  return gradient;
}

/** 渐变实例对应的模型 Paint，读回局部样式时不必从坐标反推 */
const gradientPaints = new WeakMap<object, Paint>();

const PAINT_KEYS = ['fill', 'stroke'] as const;

/** 同一段文字共用一个渐变实例：Fabric 按引用判断相邻文字的样式是否相同 */
const charGradients = new WeakMap<object, string | Gradient<string, any>>();

function toFabricCharStyle(style: Record<string, unknown>): Record<string, unknown> {
  const next = { ...style };
  for (const key of PAINT_KEYS) {
    const paint = next[key] as Paint | undefined;
    if (!paint || typeof paint === 'string') continue;
    if (!charGradients.has(paint)) charGradients.set(paint, toFabricFill(paint, '#000000'));
    next[key] = charGradients.get(paint);
  }
  return next;
}

/** Fabric 导出 SVG 时只输出整体填充的渐变定义，局部渐变会引用不存在的 id 而不显示，在此补上 */
function includeCharGradients(obj: FabricObject): void {
  if (obj instanceof Group) return obj.getObjects().forEach(includeCharGradients);
  if (!(obj instanceof Textbox)) return;
  const gradients = new Set<Gradient<string, any>>();
  for (const line of Object.values(obj.styles)) {
    for (const style of Object.values(line)) {
      for (const key of PAINT_KEYS) if (style[key] instanceof Gradient) gradients.add(style[key] as Gradient<string, any>);
    }
  }
  if (gradients.size === 0) return;
  const toSVG = obj._toSVG.bind(obj);
  obj._toSVG = () => [...[...gradients].map(gradient => gradient.toSVG(obj)), ...toSVG()];
}

function fromFabricCharStyle(style: Record<string, unknown>): Record<string, unknown> {
  const next = { ...style };
  for (const key of PAINT_KEYS) {
    const value = next[key];
    if (value instanceof Gradient) next[key] = gradientPaints.get(value) ?? normalizePaint(value.toObject(), '#000000');
  }
  return next;
}

/** 文字内容、样式与换行宽度；测量与渲染共用，保证两者结果一致 */
function toTextboxProps(el: TextElement) {
  return {
    text: el.text,
    width: el.width,
    fontFamily: el.fontFamily,
    fontSize: el.fontSize,
    fontWeight: el.fontWeight ?? 'normal',
    fontStyle: el.fontStyle ?? 'normal',
    underline: el.underline ?? false,
    linethrough: el.linethrough ?? false,
    charSpacing: el.charSpacing ?? 0,
    textAlign: el.textAlign ?? 'left',
    lineHeight: el.lineHeight ?? 1.2,
    splitByGrapheme: el.splitByGrapheme ?? false,
    // 描边画在填充后面且用圆角连接：填充盖住描边的内半边，笔画不会变细，粗描边只向字外展开，也不出尖角
    paintFirst: 'stroke',
    strokeLineJoin: 'round',
    // 关闭自动换行时空格处也不断行；在此固定，排版结果才不受是否安装其他插件影响
    _wordJoiners: /[\t\r]/,
    styles: toFabricTextStyles(el.styles, el.text, toFabricCharStyle),
  };
}

const collectTexts = (elements: readonly DesignElement[]): TextElement[] =>
  elements.flatMap(el => (el.type === 'group' ? collectTexts(el.children) : el.type === 'text' ? [el] : []));

const FONT_TIMEOUT = 6000;
const MEASURE_CACHE_LIMIT = 1000;

/** 当前版本尚未渲染的元素类型（含组内），导出时用于提示而不是静默缺失 */
function listUnrendered(elements: readonly DesignElement[]): string[] {
  return elements.flatMap(el =>
    el.type === 'group' ? listUnrendered(el.children) : el.type === 'unknown' ? [el.originalType] : []
  );
}

const collectImages = (objects: readonly FabricObject[]): FabricImage[] =>
  objects.flatMap(obj => (obj instanceof Group ? collectImages(obj.getObjects()) : obj instanceof FabricImage ? [obj] : []));

const isCropping = (obj: FabricObject): boolean => Boolean((obj as any).__ydesignCropping);

/**
 * 默认内置的 FabricRenderer（仅存在于 @ydesign/core 根入口，不被 @ydesign/core/headless 导入）。
 *
 * 文档模型是唯一事实来源：
 * - 模型 → 画布：创建、更新、图片加载完成都只走 `syncObject`，几何约定见 models/geometry.ts。
 * - 画布 → 模型：用户交互只通过 `readTransforms` 读出增量并作为 RendererInput 上报。
 */
export class FabricRenderer implements Renderer {
  public readonly name = 'fabric';
  public readonly capabilities: RendererCapabilities = {
    textEditing: true,
    imageCrop: true,
    imageFilters: true,
    exportImage: true,
    exportSVG: true,
    overlay: true,
  };

  private canvas: Canvas | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private container: HTMLElement | null = null;
  private objectMap = new Map<string, FabricObject>();
  /** 每个 Fabric 对象当前对应的文档元素 */
  private models = new WeakMap<FabricObject, DesignElement>();
  /** 已解码的图片，避免撤销或切页重建对象时闪烁 */
  private imageCache = new Map<string, HTMLImageElement>();
  /** 相同内容与样式的文字尺寸；字体加载后清空 */
  private textSizes = new Map<string, { width: number; height: number }>();
  /** 已请求过的字体，避免加载失败后反复重试 */
  private requestedFonts = new Set<string>();
  private editingText: Textbox | null = null;
  private reportedEditing: TextEditingState | null = null;
  private selectedIds: readonly string[] = [];
  private lastViewport: Viewport | null = null;
  /** 透明背景时的棋盘格底纹与半透明底色层（非文档元素，复用同一对象） */
  private checkerboard: Rect | null = null;
  private backgroundTint: Rect | null = null;
  private inputListeners = new Set<(input: RendererInput) => void>();
  private mountListeners = new Set<(canvas: Canvas) => void | (() => void)>();
  private mountCleanups: Array<() => void> = [];
  private isApplyingFromCore = false;
  private options: FabricRendererOptions;

  constructor(options: FabricRendererOptions = {}) {
    this.options = options;
  }

  /** 供 renderer: 'fabric' 插件读取底层 fabric.Canvas（未挂载时返回 null） */
  public getCanvas(): Canvas | null {
    return this.canvas;
  }

  /** 画布对象对应的文档元素；非文档对象（画板、参考线等）返回 undefined */
  public getElement(obj: FabricObject): DesignElement | undefined {
    return this.models.get(obj);
  }

  /** 按文档重新同步顶层对象。插件临时接管对象后调用，文档没有变化时也能恢复原样 */
  public refreshObject(obj: FabricObject): void {
    const el = this.models.get(obj);
    if (!el) return;
    this.syncObject(obj, el);
    this.canvas?.requestRenderAll();
  }

  /** 供 WorkareaHandler 等插件读取画布外层容器 */
  public getContainer(): HTMLElement | null {
    return this.container;
  }

  /** 订阅 Fabric Canvas 挂载时机，若已挂载则立即执行；返回的清理函数会在 unmount/destroy 时自动调用 */
  public onMount(listener: (canvas: Canvas) => void | (() => void)): () => void {
    this.mountListeners.add(listener);
    if (this.canvas) {
      const cleanup = listener(this.canvas);
      if (typeof cleanup === 'function') {
        this.mountCleanups.push(cleanup);
      }
    }
    return () => {
      this.mountListeners.delete(listener);
    };
  }

  public mount(container: HTMLElement): void {
    // 若同一 renderer 重复挂载（如 React StrictMode），先清理旧 canvas 与事件，避免叠加双画布
    if (this.canvas || this.canvasEl) {
      this.cleanupMountedCanvas();
    }

    this.container = container;
    const canvasEl = document.createElement('canvas');
    container.appendChild(canvasEl);
    this.canvasEl = canvasEl;

    const width = this.options.width ?? (container.clientWidth || 800);
    const height = this.options.height ?? (container.clientHeight || 600);

    const canvas = new Canvas(canvasEl, {
      width,
      height,
      preserveObjectStacking: true,
    });
    this.canvas = canvas;
    this.bindCanvasEvents(canvas);
    this.bindTextEvents(canvas);
    this.watchFonts();

    for (const listener of Array.from(this.mountListeners)) {
      const cleanup = listener(canvas);
      if (typeof cleanup === 'function') {
        this.mountCleanups.push(cleanup);
      }
    }
  }

  public render(page: DesignPage): void {
    const canvas = this.canvas;
    if (!canvas) return;
    // 撤销等操作会重建全部对象，正在编辑的文字需要恢复编辑状态与光标
    const editing = this.reportedEditing;
    this.withCoreGuard(() => {
      canvas.discardActiveObject();
      // 只移除文档元素，保留画板与标尺参考线等辅助对象
      for (const obj of [...canvas.getObjects()]) {
        if (idOf(obj)) canvas.remove(obj);
      }
      this.objectMap.clear();

      const workarea = canvas.getObjects().find(obj => (obj as any).id === 'workarea');
      const fill = toFabricFill(page.background, '#ffffff');
      // 渐变（百分比坐标按对象尺寸换算）与半透明背景都不能直接用 backgroundColor 承接，
      // 非画板模式改由页面尺寸的底色层承接，见 syncBackgroundLayers
      const needsLayers = paintHasAlpha(page.background) || typeof fill !== 'string';
      if (workarea) {
        // Workarea 模式：视口保持透明，由画板对象承接页面尺寸与背景
        workarea.set({ width: page.width, height: page.height, fill });
        workarea.setCoords();
        if (canvas.clipPath) {
          canvas.clipPath.set({ width: page.width, height: page.height });
          canvas.clipPath.setCoords();
        }
        canvas.sendObjectToBack(workarea);
      } else if (needsLayers) {
        canvas.backgroundColor = 'transparent';
      } else {
        canvas.backgroundColor = fill;
      }
      this.syncBackgroundLayers(page, Boolean(workarea), fill);

      for (const el of page.children) this.addElement(el);
      this.applySelection();
      if (editing && this.selectedIds.includes(editing.elementId)) this.startTextEditing(editing.elementId, editing);
      canvas.requestRenderAll();
    });
  }

  /**
   * 为半透明背景铺棋盘格底纹，为渐变/半透明背景提供页面尺寸的底色层。
   * 画板模式下底色由 workarea 本身承接，这里只维护底纹；底纹永不参与导出。
   * 两层都使用左上角原点固定在页面左上角（0, 0)，每次渲染按顺序重排到最下层。
   */
  private syncBackgroundLayers(page: DesignPage, hasWorkarea: boolean, fill: string | Gradient<string, any>): void {
    const canvas = this.canvas!;
    const showChecker = paintHasAlpha(page.background);
    const useTint = !hasWorkarea && (showChecker || typeof fill !== 'string');
    if (!showChecker && !useTint) {
      if (this.checkerboard) canvas.remove(this.checkerboard);
      if (this.backgroundTint) canvas.remove(this.backgroundTint);
      return;
    }

    if (this.checkerboard) canvas.remove(this.checkerboard);
    if (this.backgroundTint) canvas.remove(this.backgroundTint);

    if (showChecker) {
      if (!this.checkerboard) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = 16;
        const tileCtx = tile.getContext('2d')!;
        tileCtx.fillStyle = '#ffffff';
        tileCtx.fillRect(0, 0, 16, 16);
        tileCtx.fillStyle = '#d6d6da';
        tileCtx.fillRect(0, 0, 8, 8);
        tileCtx.fillRect(8, 8, 8, 8);
        this.checkerboard = new Rect({
          fill: new Pattern({ source: tile, repeat: 'repeat' }),
          selectable: false,
          evented: false,
          excludeFromExport: true,
          objectCaching: false,
        });
        (this.checkerboard as any).id = '__ydesign_checkerboard__';
        // excludeFromExport 只影响 JSON/SVG；导出位图时 Fabric 会换用另一个 context 绘制，在此跳过
        const checker = this.checkerboard;
        const render = checker.render.bind(checker);
        checker.render = ctx => {
          if (ctx === canvas.contextContainer) render(ctx);
        };
      }
      this.checkerboard.set({ originX: 'left', originY: 'top', left: 0, top: 0, width: page.width, height: page.height });
      this.checkerboard.setCoords();
      canvas.insertAt(0, this.checkerboard);
    }

    if (useTint) {
      if (!this.backgroundTint) {
        this.backgroundTint = new Rect({ selectable: false, evented: false, objectCaching: false });
        (this.backgroundTint as any).id = '__ydesign_page_background__';
      }
      this.backgroundTint.set({ originX: 'left', originY: 'top', left: 0, top: 0, width: page.width, height: page.height, fill });
      this.backgroundTint.setCoords();
      canvas.insertAt(showChecker ? 1 : 0, this.backgroundTint);
    }
  }

  public applyChanges(changeSet: ChangeSet): void {
    const canvas = this.canvas;
    if (!canvas) return;
    this.withCoreGuard(() => {
      // ActiveSelection 内子对象使用选区局部坐标，写入前先拆开，写完再按 selectedIds 重建
      if (canvas.getActiveObject() instanceof ActiveSelection) canvas.discardActiveObject();

      for (const change of changeSet.changes) {
        if (change.type === 'page:replace') {
          this.render(change.page);
        } else if (change.type === 'element:add') {
          this.addElement(change.element, change.index);
        } else if (change.type === 'element:update') {
          this.updateElement(change.id, change.patch);
        } else if (change.type === 'element:remove') {
          this.removeElement(change.id);
        }
      }

      this.applySelection();
      canvas.requestRenderAll();
    });
  }

  public setSelection(ids: readonly string[]): void {
    this.selectedIds = [...ids];
    if (!this.canvas) return;
    this.withCoreGuard(() => {
      this.applySelection();
      this.canvas!.requestRenderAll();
    });
  }

  /** 让画布选中框与 selectedIds 一致；已一致时不重建，避免打断正在进行的鼠标交互 */
  private applySelection(): void {
    const canvas = this.canvas!;
    const objects = this.selectedIds
      .map(id => this.objectMap.get(id))
      .filter((obj): obj is FabricObject => Boolean(obj));
    const active = canvas.getActiveObjects();
    if (active.length === objects.length && objects.every(obj => active.includes(obj))) {
      this.syncSelectionControls();
      return;
    }
    canvas.discardActiveObject();
    if (objects.length === 1) canvas.setActiveObject(objects[0]);
    else if (objects.length > 1) canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
    this.syncSelectionControls();
  }

  /** 多选中含锁定元素时，整个选区不可拖拽变换；含文字时只保留四角控制点，避免把文字拉变形 */
  private syncSelectionControls(): void {
    const active = this.canvas?.getActiveObject();
    if (!(active instanceof ActiveSelection)) return;
    const stretchable = !active.getObjects().some(obj => obj instanceof Textbox);
    active.setControlsVisibility({ ml: stretchable, mr: stretchable, mt: stretchable, mb: stretchable });
    this.setLocked(
      active,
      active.getObjects().some(obj => this.models.get(obj)?.locked)
    );
  }

  public setViewport(viewport: Viewport): void {
    if (!this.canvas) return;
    const vpt = this.canvas.viewportTransform;
    if (vpt[0] === viewport.zoom && vpt[4] === viewport.x && vpt[5] === viewport.y) return;
    this.lastViewport = { ...viewport };
    this.withCoreGuard(() => {
      this.canvas!.setViewportTransform([viewport.zoom, 0, 0, viewport.zoom, viewport.x, viewport.y]);
      this.canvas!.requestRenderAll();
    });
  }

  public resize(width: number, height: number): void {
    if (!this.canvas) return;
    this.withCoreGuard(() => {
      this.canvas!.setDimensions({ width, height });
      this.canvas!.requestRenderAll();
    });
  }

  public getViewportSize(): { width: number; height: number } | null {
    return this.canvas ? { width: this.canvas.getWidth(), height: this.canvas.getHeight() } : null;
  }

  public getImageNaturalSize(src: string): { width: number; height: number } | null {
    const img = this.imageCache.get(src);
    if (!img) return null;
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    return width > 0 && height > 0 ? { width, height } : null;
  }

  public async exportImage(page: DesignPage, options: ExportImageOptions = {}): Promise<Blob> {
    const format = options.format ?? 'png';
    const dims = resolveExportDimensions(page, options);
    const { strategy, feasible } = resolveExportStrategy(dims, options);
    const dpi = options.size || options.dpi ? dims.dpi : undefined;
    if (strategy === 'direct' && !feasible) assertCanvasSize(dims.width, dims.height);
    return this.withExportCanvas(page, options, async canvas => {
      if (strategy === 'tiled') return exportTiledPng(canvas, dims, { ...options, dpi });
      // JPEG 没有透明通道，不铺底会变成黑色
      if (format === 'jpeg') {
        canvas.insertAt(0, new Rect({ originX: 'left', originY: 'top', left: 0, top: 0, width: page.width, height: page.height, strokeWidth: 0, fill: '#ffffff' }));
      }
      const output = renderRegion(canvas, dims.multiplier, 0, 0, dims.width, dims.height);
      try {
        const blob = await new Promise<Blob>((resolve, reject) => {
          output.toBlob(
            result => (result ? resolve(result) : reject(new Error(`导出失败：浏览器无法生成 ${output.width} × ${output.height} 的图片，请降低倍率`))),
            `image/${format}`,
            options.quality ?? 1
          );
        });
        options.signal?.throwIfAborted();
        options.onProgress?.(1);
        return dpi ? await embedDpi(blob, dpi) : blob;
      } finally {
        // 立即释放位图内存，不等垃圾回收
        output.width = output.height = 0;
      }
    });
  }

  public async exportSVG(page: DesignPage, options: ExportSvgOptions = {}): Promise<string> {
    return this.withExportCanvas(page, options, async canvas => {
      canvas.getObjects().forEach(includeCharGradients);
      const svg = canvas.toSVG({
        viewBox: { x: 0, y: 0, width: page.width, height: page.height },
        width: String(page.width),
        height: String(page.height),
      });
      const css = await getFontFaceCss(collectFontFamilies(page.children), options.embedFonts ?? true);
      return css ? svg.replace('<defs>', () => `<defs>\n<style type="text/css"><![CDATA[\n${css.replace(/]]>/g, ']]\\3e ')}\n]]></style>`) : svg;
    });
  }

  /** 导出前将带 `originalSrc` 的图片替换为高清原图；若有裁剪，按两图尺寸比例换算裁剪框 */
  private async resolveExportElements(elements: readonly DesignElement[], ignoreMissingImages?: boolean): Promise<DesignElement[]> {
    const loadSize = async (src: string): Promise<{ width: number; height: number } | null> => {
      const cached = this.getImageNaturalSize(src);
      if (cached) return cached;
      try {
        const img = await util.loadImage(src, { crossOrigin: 'anonymous' });
        this.imageCache.set(src, img);
        return { width: img.naturalWidth || img.width, height: img.naturalHeight || img.height };
      } catch {
        return null;
      }
    };

    const result: DesignElement[] = [];
    for (const el of elements) {
      if (el.type === 'group') {
        result.push({ ...el, children: await this.resolveExportElements(el.children, ignoreMissingImages) });
      } else if (el.type === 'image' && el.originalSrc && el.originalSrc !== el.src) {
        let crop = el.crop;
        if (crop) {
          const [previewSize, originalSize] = await Promise.all([loadSize(el.src), loadSize(el.originalSrc)]);
          if (previewSize && originalSize) {
            crop = scaleCropForOriginal(crop, previewSize, originalSize);
          } else if (!originalSize && !ignoreMissingImages) {
            throw new Error('有 1 张图片加载失败，已停止导出');
          }
        }
        result.push({ ...el, src: el.originalSrc, crop });
      } else {
        result.push(el);
      }
    }
    return result;
  }

  /**
   * 在独立的离屏画布上绘制页面，再交给 `run` 输出。
   * 与编辑画布互不影响，因此可以导出任意页，也不会带上选区、画板和棋盘格。
   */
  private async withExportCanvas<T>(page: DesignPage, options: ExportOptions, run: (canvas: StaticCanvas) => Promise<T>): Promise<T> {
    options.signal?.throwIfAborted();
    const resolvedChildren = await this.resolveExportElements(page.children, options.ignoreMissingImages);
    await this.loadFonts(collectTexts(resolvedChildren));
    const objects = resolvedChildren
      .map(el => this.createObject(el))
      .filter((obj): obj is FabricObject => Boolean(obj));
    const skipped = listUnrendered(page.children);
    if (skipped.length > 0) console.warn(`[ydesign] 以下元素类型暂不支持渲染，未包含在导出结果中：${skipped.join('、')}`);

    const failed = (await Promise.all(collectImages(objects).map(img => (img as any).__ydesignReady as Promise<string | null>))).filter(Boolean);
    if (failed.length > 0 && !options.ignoreMissingImages) {
      throw new Error(`有 ${failed.length} 张图片加载失败，已停止导出`);
    }
    objects.forEach(prepareForExport);
    options.signal?.throwIfAborted();

    const canvas = new StaticCanvas(undefined, { width: page.width, height: page.height, enableRetinaScaling: false, renderOnAddRemove: false, skipOffscreen: false });
    try {
      const background = new Rect({ originX: 'left', originY: 'top', left: 0, top: 0, width: page.width, height: page.height, strokeWidth: 0, fill: toFabricFill(page.background, '#ffffff'), objectCaching: false });
      canvas.add(background, ...objects);
      return await run(canvas);
    } finally {
      await canvas.dispose();
    }
  }

  public registerFonts(fonts: readonly FontResource[]): void {
    if (!registerFontFaces(fonts)) return;
    this.requestedFonts.clear();
    this.textSizes.clear();
  }

  public loadFont(fontFamily: string): Promise<void> {
    return loadFontFace(fontFamily);
  }

  /** 下载文字用到的字体；完成后由 watchFonts 重新排版 */
  private requestFonts(el: TextElement): void {
    for (const query of getFontQueries(el)) {
      if (this.requestedFonts.has(query) || isFontReady(query, el.text)) continue;
      this.requestedFonts.add(query);
      document.fonts.load(query, el.text).catch(cause => {
        const [fontFamily] = parseFontFamilies(query.slice(query.indexOf('16px ') + 5));
        this.emitInput({ type: 'font:error', fontFamily, cause });
      });
    }
  }

  /** 等待文字用到的字体加载完成，避免导出成后备字体；加载失败或超时则按现状导出 */
  private async loadFonts(texts: readonly TextElement[]): Promise<void> {
    if (!document.fonts) return;
    const pending = texts.flatMap(el => getFontQueries(el).filter(query => !isFontReady(query, el.text)).map(query => [query, el.text]));
    if (pending.length === 0) return;
    await Promise.race([
      Promise.allSettled(pending.map(([query, text]) => document.fonts.load(query, text))),
      new Promise(resolve => setTimeout(resolve, FONT_TIMEOUT)),
    ]);
    cache.clearFontCache();
  }

  public onInput(listener: (input: RendererInput) => void): () => void {
    this.inputListeners.add(listener);
    return () => {
      this.inputListeners.delete(listener);
    };
  }

  private cleanupMountedCanvas(): void {
    this.cancelPendingPreview();
    for (let i = this.mountCleanups.length - 1; i >= 0; i -= 1) {
      this.mountCleanups[i]();
    }
    this.mountCleanups = [];
    this.objectMap.clear();
    this.imageCache.clear();
    this.textSizes.clear();
    this.editingText = null;
    this.reportedEditing = null;
    this.lastViewport = null;
    this.checkerboard = null;
    this.backgroundTint = null;
    if (this.canvas) {
      void this.canvas.dispose();
      this.canvas = null;
    }
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.canvasEl = null;
    this.container = null;
  }

  public async destroy(): Promise<void> {
    this.cancelPendingPreview();
    for (let i = this.mountCleanups.length - 1; i >= 0; i -= 1) {
      this.mountCleanups[i]();
    }
    this.mountCleanups = [];
    this.mountListeners.clear();
    this.inputListeners.clear();
    this.objectMap.clear();
    this.imageCache.clear();
    this.textSizes.clear();
    this.editingText = null;
    this.reportedEditing = null;
    this.lastViewport = null;
    this.checkerboard = null;
    this.backgroundTint = null;
    if (this.canvas) {
      await this.canvas.dispose();
      this.canvas = null;
    }
    if (this.container) {
      this.container.innerHTML = '';
    }
    this.canvasEl = null;
    this.container = null;
  }

  private withCoreGuard(fn: () => void): void {
    const prev = this.isApplyingFromCore;
    this.isApplyingFromCore = true;
    try {
      fn();
    } finally {
      this.isApplyingFromCore = prev;
    }
  }

  private emitInput(input: RendererInput): void {
    if (this.isApplyingFromCore) return;
    for (const listener of Array.from(this.inputListeners)) {
      listener(input);
    }
  }

  // ==================== 模型 → 画布 ====================

  /** index 为元素在文档图层中的位置，缺省时置于顶层 */
  private addElement(el: DesignElement, index?: number): void {
    const canvas = this.canvas!;
    const obj = this.createObject(el);
    if (!obj) return;
    this.objectMap.set(el.id, obj);
    const siblings = canvas.getObjects().filter(o => idOf(o));
    const next = index === undefined ? undefined : siblings[index];
    if (next) canvas.insertAt(canvas.getObjects().indexOf(next), obj);
    else canvas.add(obj);
  }

  private removeElement(id: string): void {
    const obj = this.objectMap.get(id);
    if (!obj) return;
    this.canvas!.remove(obj);
    this.objectMap.delete(id);
  }

  private updateElement(id: string, patch: Partial<DesignElement>): void {
    const obj = this.objectMap.get(id);
    const prev = obj && this.models.get(obj);
    if (!obj || !prev) return;
    const next = { ...prev, ...patch } as DesignElement;
    const reusable = next.type === 'shape' && obj instanceof Polygon && (next.geometry.kind === 'polygon' || next.geometry.kind === 'star');
    if ('children' in patch || ('geometry' in patch && !reusable)) {
      // 子元素或图形几何变化时重建对应 Fabric 对象，保持图层位置不变
      const index = this.canvas!.getObjects()
        .filter(o => idOf(o))
        .indexOf(obj);
      this.removeElement(id);
      this.addElement(next, index);
      return;
    }
    this.syncObject(obj, next);
  }

  private createObject(el: DesignElement, parent?: GroupElement): FabricObject | null {
    let obj: FabricObject;
    if (el.type === 'rect') {
      obj = new Rect();
      bindStrokeAlign(obj);
      bindStrokeGeometryBox(obj);
    } else if (el.type === 'shape') {
      obj = this.createShape(el);
      bindStrokeAlign(obj);
      bindStrokeGeometryBox(obj);
    } else if (el.type === 'line') {
      obj = new LineObject();
    } else if (el.type === 'group') {
      const children = el.children
        .map(child => this.createObject(child, el))
        .filter((child): child is FabricObject => Boolean(child));
      obj = new Group(children, { layoutManager: new ModelLayoutManager() });
    } else if (el.type === 'image') {
      obj = this.createImage(el);
    } else if (el.type === 'text') {
      obj = new Textbox(el.text, { width: el.width });
      // 上下控制点只会把文字拉变形；高度由排版决定
      obj.setControlsVisibility({ mt: false, mb: false });
    } else {
      return null;
    }
    (obj as any).__ydesignId = el.id;
    this.syncObject(obj, el, parent);
    return obj;
  }

  /** 将文档元素完整同步到 Fabric 对象；组内元素使用以组中心为原点的局部坐标 */
  private syncObject(obj: FabricObject, el: DesignElement, parent?: GroupElement): void {
    const prev = this.models.get(obj);
    this.models.set(obj, el);

    obj.set({
      opacity: el.opacity,
      visible: el.visible,
      // nonScaling：投影保持文档中的像素值，拖动缩放时不会先变大再跳回
      shadow: el.shadow ? new Shadow({ ...el.shadow, nonScaling: true }) : null,
    });
    // 编辑文字时由 Fabric 接管移动锁定，结束后再恢复
    if (el.locked && obj === this.editingText) this.editingText.exitEditing();
    if (obj !== this.editingText) this.setLocked(obj, el.locked);

    if (el.type === 'rect' || el.type === 'shape' || el.type === 'line' || el.type === 'text' || (el.type === 'image' && (el.mask || hasImageCornerRadius(el)))) {
      const strokeWidth = el.strokeWidth ?? 0;
      const imageStroke = el.type === 'image' ? (typeof el.stroke === 'string' ? el.stroke : el.stroke?.stops[0]?.color) : undefined;
      obj.set({
        stroke: el.type === 'image' ? imageStroke : el.stroke ? (toFabricFill(el.stroke, '#000000') as any) : undefined,
        strokeWidth,
        strokeDashArray: 'strokeDash' in el ? (el.strokeDash?.map(n => n * strokeWidth) ?? null) : null,
        // 缩放过程中描边保持文档中的粗细
        strokeUniform: true,
      });
    }
    if (el.type === 'rect' || el.type === 'shape') {
      setObjectStrokeAlign(obj, resolveStrokeAlign(el));
    }
    if (el.type === 'rect' || el.type === 'shape' || el.type === 'line') {
      obj.set({ strokeLineCap: el.strokeCap ?? 'butt' });
    }
    if (el.type === 'rect' || el.type === 'shape') {
      obj.set({ strokeLineJoin: el.strokeJoin ?? 'miter' });
    }
    if (el.type === 'line') {
      obj.set({ startMarker: el.startMarker ?? 'none', endMarker: el.endMarker ?? 'none' } as Partial<LineObject>);
    }
    if (obj instanceof Textbox && el.type === 'text') this.syncText(obj, el, prev as TextElement | undefined);
    if (el.type === 'rect') {
      obj.set({ fill: toFabricFill(el.fill, '#cccccc'), rx: el.rx ?? 0, ry: el.ry ?? 0 });
    }
    if (el.type === 'shape') {
      obj.set({ fill: toFabricFill(el.fill, '#cccccc') });
    }
    if (obj instanceof FabricImage && el.type === 'image') {
      const prevImage = prev as ImageElement | undefined;
      if (prevImage && prevImage.src !== el.src) this.loadImage(obj, el.src);
      if ((prevImage?.filters ?? []) !== (el.filters ?? []) && (prevImage?.filters || el.filters)) {
        this.applyFiltersToImage(obj, el.filters);
      }
      this.syncImageContour(obj, el);
    }

    // 裁剪过程中几何由裁剪插件接管，结束后以完整补丁写回
    if (isCropping(obj)) return;

    obj.set({
      originX: 'center',
      originY: 'center',
      left: el.x + el.width / 2 - (parent ? parent.width / 2 : 0),
      top: el.y + el.height / 2 - (parent ? parent.height / 2 : 0),
      angle: normalizeAngle(el.rotation),
      skewX: el.skewX ?? 0,
      skewY: el.skewY ?? 0,
      flipX: el.flipX ?? false,
      flipY: el.flipY ?? false,
    });
    if (obj instanceof FabricImage && el.type === 'image') {
      this.syncImageSize(obj, el);
    } else if (el.type === 'shape') {
      this.syncShapeSize(obj, el);
    } else if (obj instanceof Textbox && el.type === 'text') {
      obj.set({ scaleX: el.scaleX, scaleY: el.scaleY });
      this.placeText(obj, el, parent);
    } else {
      obj.set({ width: el.width, height: el.height, scaleX: el.scaleX, scaleY: el.scaleY });
    }
    obj.setCoords();
  }

  private syncText(obj: Textbox, el: TextElement, prev?: TextElement): void {
    const { text, styles, ...rest } = toTextboxProps(el);
    // 输入法组字等尚未写回文档的内容以画布为准，只有文档内容变化时才覆盖
    const pending = obj === this.editingText && prev?.text === el.text && obj.text !== el.text;
    obj.set({ ...rest, ...(pending ? {} : { text, styles: styles as any }), fill: toFabricFill(el.fill, '#111827'), editable: !el.locked });
    if (obj !== this.editingText || pending) return;
    const input = obj.hiddenTextarea;
    if (input && input.value !== text) {
      input.value = text;
      this.selectText(obj, obj.selectionStart, obj.selectionEnd);
    }
  }

  /** 高度由排版决定，尺寸变化时保持左上角不动 */
  private placeText(obj: Textbox, el: TextElement, parent?: GroupElement): void {
    const box = resizeFromTopLeft(el, obj.width, obj.height);
    obj.set({
      left: box.x + box.width / 2 - (parent ? parent.width / 2 : 0),
      top: box.y + box.height / 2 - (parent ? parent.height / 2 : 0),
    });
    obj.setCoords();
  }

  /** 按 geometry.kind 映射到 Fabric 原生图形类 */
  private createShape(el: ShapeElement): FabricObject {
    const g = el.geometry;
    if (g.kind === 'ellipse') return new Ellipse({ rx: el.width / 2, ry: el.height / 2 });
    if (g.kind === 'polygon') return new Polygon(getPolygonPoints(g.sides, el.width, el.height));
    if (g.kind === 'star') return new Polygon(getStarPoints(g.points, g.innerRatio, el.width, el.height));
    return new Path(g.d);
  }

  /** 同步原生图形尺寸到文档 width/height，使包围盒与模型严格一致 */
  private syncShapeSize(obj: FabricObject, el: ShapeElement): void {
    const g = el.geometry;
    if (obj instanceof Ellipse && g.kind === 'ellipse') {
      obj.set({ rx: el.width / 2, ry: el.height / 2, scaleX: el.scaleX, scaleY: el.scaleY });
      return;
    }
    if (obj instanceof Polygon && (g.kind === 'polygon' || g.kind === 'star')) {
      const points =
        g.kind === 'polygon'
          ? getPolygonPoints(g.sides, el.width, el.height)
          : getStarPoints(g.points, g.innerRatio, el.width, el.height);
      obj.set({ points });
      obj.setDimensions();
      obj.set({ scaleX: el.scaleX, scaleY: el.scaleY, dirty: true });
      return;
    }
    // Path 的 width/height 是路径原始包围盒，通过 scale 映射到文档尺寸（与图片一致）
    const baseW = obj.width || 1;
    const baseH = obj.height || 1;
    obj.set({
      scaleX: (el.width * el.scaleX) / baseW,
      scaleY: (el.height * el.scaleY) / baseH,
    });
  }

  /** 拖动缩放期间抵消 scale 对圆角的拉伸，使圆角始终等于文档中的数值 */
  private keepCornerRadius(target: FabricObject): void {
    const objects = target instanceof ActiveSelection ? target.getObjects() : [target];
    for (const obj of objects) {
      const el = this.models.get(obj);
      if (el?.type === 'rect' && (el.rx || el.ry)) {
        const scaling = obj.getObjectScaling();
        obj.set({ rx: ((el.rx ?? 0) * el.scaleX) / scaling.x, ry: ((el.ry ?? 0) * el.scaleY) / scaling.y });
        continue;
      }
      if (el?.type !== 'image' || !(el.rx || el.ry) || !(obj instanceof FabricImage) || isCropping(obj)) continue;
      const scaling = obj.getObjectScaling();
      obj.set({
        clipPath: createImageClipPath(el, obj.width, obj.height, scaling.x, scaling.y),
        dirty: true,
      });
    }
  }

  private setLocked(obj: FabricObject, locked: boolean): void {
    obj.set({
      lockMovementX: locked,
      lockMovementY: locked,
      lockRotation: locked,
      lockScalingX: locked,
      lockScalingY: locked,
    });
  }

  /** Fabric 图片的 width/height 是源图像素（裁剪窗），显示尺寸通过 scale 体现 */
  private syncImageSize(img: FabricImage, el: ImageElement): void {
    const natural = img.getOriginalSize();
    const crop = (img as any).__ydesignLoading ? undefined : el.crop;
    const width = crop?.width || natural.width || 1;
    const height = crop?.height || natural.height || 1;
    img.set({
      cropX: crop?.x ?? 0,
      cropY: crop?.y ?? 0,
      width,
      height,
      scaleX: (el.width * el.scaleX) / width,
      scaleY: (el.height * el.scaleY) / height,
      clipPath: createImageClipPath(el, width, height, (el.width * el.scaleX) / width, (el.height * el.scaleY) / height),
      // 圆角和蒙版每帧都要重绘裁切，关掉缓存可避免拖动圆角时反复重建缓存
      objectCaching: !(el.mask || hasImageCornerRadius(el)),
      dirty: true,
    });
    const imageObj = img as FabricImage & { maskGeometry?: ImageElement['mask']; __ydesignImage?: ImageElement };
    imageObj.maskGeometry = el.mask;
    imageObj.__ydesignImage = el;
  }

  /**
   * 图片先以透明占位同步进入画布，加载完成后原地替换像素。
   * 因此加载期间的选中、图层顺序、修改与删除都与普通元素一致。
   */
  private createImage(el: ImageElement): FabricImage {
    const placeholder = document.createElement('canvas');
    placeholder.width = Math.max(1, Math.min(2048, Math.round(el.width)));
    placeholder.height = Math.max(1, Math.min(2048, Math.round(el.height)));
    const img = new FabricImage(placeholder);
    bindStrokeGeometryBox(img);
    bindMaskedImageStroke(img, () => {
      const model = this.models.get(img);
      return model?.type === 'image' ? model : undefined;
    });
    this.loadImage(img, el.src);
    return img;
  }

  /** `__ydesignReady` 在加载结束后得到 null（成功）或失败的 src，供导出前等待 */
  private loadImage(img: FabricImage, src: string): void {
    const state = img as any;
    state.__ydesignSrc = src;
    const cached = this.imageCache.get(src);
    if (cached) {
      state.__ydesignLoading = false;
      state.__ydesignReady = Promise.resolve(null);
      img.setElement(cached);
      return;
    }
    state.__ydesignLoading = true;
    const canvas = this.canvas;
    const isStale = () => this.canvas !== canvas || state.__ydesignSrc !== src;
    state.__ydesignReady = util.loadImage(src, { crossOrigin: 'anonymous' }).then(
      element => {
        if (isStale()) return src;
        this.imageCache.set(src, element);
        state.__ydesignLoading = false;
        img.setElement(element);
        this.refreshImage(img);
        return null;
      },
      error => {
        if (isStale()) return src;
        // 加载失败时显示灰色占位，元素仍可选中、移动和删除
        const placeholder = img.getElement();
        if (placeholder instanceof HTMLCanvasElement) {
          const ctx = placeholder.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#e5e7eb';
            ctx.fillRect(0, 0, placeholder.width, placeholder.height);
          }
        }
        this.refreshImage(img);
        console.warn(`[ydesign] 图片加载失败：${src.slice(0, 120)}`, error);
        return src;
      }
    );
  }

  private refreshImage(img: FabricImage): void {
    const el = this.models.get(img);
    if (el?.type === 'image' && !isCropping(img)) {
      this.syncImageSize(img, el);
      this.syncImageContour(img, el);
    }
    img.set('dirty', true);
    img.group?.set('dirty', true);
    img.setCoords();
    this.canvas?.requestRenderAll();
  }

  /** 无蒙版且无圆角时沿透明像素轮廓描边；有蒙版或圆角时沿可见形状描边 */
  private syncImageContour(img: FabricImage, el: ImageElement): void {
    if (el.mask || hasImageCornerRadius(el)) {
      patchImageRender(img, { enabled: false, color: '#000000', width: 0 });
      return;
    }
    img.set({ stroke: undefined, strokeWidth: 0, strokeDashArray: null });
    const color = typeof el.stroke === 'string' ? el.stroke : el.stroke?.stops[0]?.color;
    const width = el.strokeWidth ?? 0;
    patchImageRender(img, {
      enabled: Boolean(color && width > 0),
      color: color || '#000000',
      width,
      align: 'outside',
    });
  }

  private applyFiltersToImage(img: FabricImage, specs?: ImageElement['filters']): void {
    img.filters = createFabricFilters(specs);
    img.applyFilters();
  }

  // ==================== 画布 → 模型 ====================

  /** 读取单个对象相对文档模型的变换增量；矩阵已包含所在 ActiveSelection 的变换 */
  private readTransform(obj: FabricObject): TransformUpdate | null {
    const el = this.models.get(obj);
    if (!el) return null;

    const [a, b, c, d, cx, cy] = obj.calcTransformMatrix();
    // 先还原元素自身的翻转，剩余的镜像只可能来自选区整体翻转
    const signX = obj.flipX ? -1 : 1;
    const signY = obj.flipY ? -1 : 1;
    const matrix: TMat2D = [a * signX, b * signX, c * signY, d * signY, 0, 0];
    const { angle, scaleX, scaleY, skewX } = util.qrDecompose(matrix);
    const mirrored = scaleY < 0;
    const absScaleX = Math.abs(scaleX);
    const absScaleY = Math.abs(scaleY);
    const nextSkewX = Math.abs(skewX) > GEOMETRY_EPSILON ? roundGeometry(skewX) : 0;
    const skewed = nextSkewX !== 0 || Math.abs(el.skewX ?? 0) > GEOMETRY_EPSILON || Math.abs(el.skewY ?? 0) > GEOMETRY_EPSILON;

    const update: TransformUpdate = { id: el.id, x: 0, y: 0, rotation: normalizeAngle(roundGeometry(angle)) };
    const visualW = obj.width * absScaleX;
    const visualH = obj.height * absScaleY;
    const resized = Math.abs(visualW - el.width * el.scaleX) > GEOMETRY_EPSILON || Math.abs(visualH - el.height * el.scaleY) > GEOMETRY_EPSILON;
    let { width, height } = el;
    if (el.type === 'group' || skewed) {
      // 斜切发生在缩放之前，不能把缩放折进宽高
      if (Math.abs(absScaleX - el.scaleX) > GEOMETRY_EPSILON) update.scaleX = absScaleX;
      if (Math.abs(absScaleY - el.scaleY) > GEOMETRY_EPSILON) update.scaleY = absScaleY;
    } else if (resized && el.type === 'text') {
      const folded = foldTextScale({ ...el, width: obj.width, height: obj.height }, absScaleX, absScaleY);
      ({ width, height } = folded);
      Object.assign(update, folded);
    } else if (resized) {
      // 叶子元素的缩放直接折算进宽高
      width = roundGeometry(visualW);
      height = roundGeometry(visualH);
      Object.assign(update, { width, height, scaleX: 1, scaleY: 1 });
    }
    update.x = roundGeometry(cx - width / 2);
    update.y = roundGeometry(cy - height / 2);

    const flipX = Boolean(obj.flipX);
    const flipY = Boolean(obj.flipY) !== mirrored;
    if (flipX !== Boolean(el.flipX)) update.flipX = flipX;
    if (flipY !== Boolean(el.flipY)) update.flipY = flipY;
    if (nextSkewX !== (el.skewX ?? 0)) update.skewX = nextSkewX || undefined;
    if ((el.skewY ?? 0) !== 0) update.skewY = undefined;
    return update;
  }

  private readTransforms(target: FabricObject): TransformUpdate[] {
    const objects = target instanceof ActiveSelection ? target.getObjects() : [target];
    return objects
      .map(obj => this.readTransform(obj))
      .filter((update): update is TransformUpdate => Boolean(update));
  }

  private previewRafId: number | null = null;
  private pendingPreviewTarget: FabricObject | null = null;

  private cancelPendingPreview(): void {
    if (this.previewRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.previewRafId);
    }
    this.previewRafId = null;
    this.pendingPreviewTarget = null;
  }

  private bindCanvasEvents(canvas: Canvas): void {
    const onSelectionChange = () => {
      if (this.isApplyingFromCore) return;
      this.selectedIds = canvas
        .getActiveObjects()
        .map(idOf)
        .filter((id): id is string => Boolean(id));
      this.syncSelectionControls();
      this.emitInput({ type: 'selection:change', ids: this.selectedIds });
    };
    canvas.on('selection:created', onSelectionChange);
    canvas.on('selection:updated', onSelectionChange);
    canvas.on('selection:cleared', onSelectionChange);

    // 工作区自适应、窗口缩放等会直接修改画布视口，绘制后统一回报给 Core
    canvas.on('after:render', ({ ctx }) => {
      if (ctx !== canvas.getContext() || this.inputListeners.size === 0) return;
      const vpt = canvas.viewportTransform;
      const viewport = { zoom: vpt[0], x: vpt[4], y: vpt[5] };
      const last = this.lastViewport;
      if (last && last.zoom === viewport.zoom && last.x === viewport.x && last.y === viewport.y) return;
      this.lastViewport = viewport;
      for (const listener of Array.from(this.inputListeners)) listener({ type: 'viewport:change', viewport });
    });

    canvas.on('mouse:wheel', ({ e }) => {
      // Firefox 等按“行”上报滚动量，折算为像素
      const unit = e.deltaMode === 1 ? 16 : 1;
      this.emitInput({
        type: 'wheel',
        deltaX: e.deltaX * unit,
        deltaY: e.deltaY * unit,
        zoom: e.ctrlKey || e.metaKey,
        preventDefault: () => e.preventDefault(),
      });
    });

    const flushPreview = () => {
      this.previewRafId = null;
      const target = this.pendingPreviewTarget;
      this.pendingPreviewTarget = null;
      if (!target || isCropping(target)) return;
      const updates = this.readTransforms(target);
      if (updates.length > 0) {
        this.emitInput({ type: 'transform:preview', updates });
      }
    };

    const schedulePreview = (target?: FabricObject) => {
      if (!target || isCropping(target)) return;
      this.pendingPreviewTarget = target;
      if (typeof requestAnimationFrame === 'function') {
        if (this.previewRafId === null) {
          this.previewRafId = requestAnimationFrame(flushPreview);
        }
      } else {
        flushPreview();
      }
    };

    const defaultScaleKey = canvas.uniScaleKey;
    canvas.on('before:transform', ({ transform }) => {
      const { target, action } = transform;
      const objects = target instanceof ActiveSelection ? target.getObjects() : [target];
      // 文字只能等比缩放（按 Shift 也不拉伸），缩放结果才能折算成字号
      canvas.uniScaleKey = objects.some(obj => obj instanceof Textbox) ? null : defaultScaleKey;
      // 拖动左右边改变宽度时保持顶部不动，换行增减只影响底部；按住 Alt 仍从中心展开
      if (target instanceof Textbox && action === 'resizing' && transform.originX !== 'center') transform.originY = 'top';
    });

    canvas.on('object:moving', e => schedulePreview(e.target));
    canvas.on('object:scaling', e => {
      this.keepCornerRadius(e.target);
      schedulePreview(e.target);
    });
    canvas.on('object:rotating', e => schedulePreview(e.target));
    canvas.on('object:resizing', e => schedulePreview(e.target));
    canvas.on('object:modified', e => {
      this.cancelPendingPreview();
      // 参数控制点（圆角、内径）不改变几何，由对应插件以命令写回；文字编辑结束由 commitText 写回
      if (!e.target || (e.target instanceof Textbox && !e.transform) || isCropping(e.target) || e.action === PARAM_ACTION) return;
      const updates = this.readTransforms(e.target);
      if (updates.length > 0) {
        this.emitInput({ type: 'transform:commit', updates });
      }
    });
  }

  // ==================== 文字编辑 ====================

  public measureText(el: TextElement): { width: number; height: number } | null {
    if (!this.canvas) return null;
    const { text, width, fontFamily, fontSize, fontWeight, fontStyle, charSpacing, lineHeight, splitByGrapheme, styles } = el;
    const key = JSON.stringify([text, width, fontFamily, fontSize, fontWeight, fontStyle, charSpacing, lineHeight, splitByGrapheme, styles]);
    let size = this.textSizes.get(key);
    if (!size) {
      this.requestFonts(el);
      const { text: content, ...props } = toTextboxProps(el);
      const box = new Textbox(content, props as any);
      size = { width: roundGeometry(box.width), height: roundGeometry(box.height) };
      if (this.textSizes.size >= MEASURE_CACHE_LIMIT) this.textSizes.clear();
      this.textSizes.set(key, size);
    }
    return size;
  }

  /** 缺省全选文字，便于直接输入替换 */
  public startTextEditing(id: string, range?: { start: number; end: number }): boolean {
    const canvas = this.canvas;
    const obj = this.objectMap.get(id);
    if (!canvas || !(obj instanceof Textbox) || !obj.editable || !obj.visible) return false;
    if (canvas.getActiveObject() !== obj) canvas.setActiveObject(obj);
    obj.enterEditing();
    if (range) this.selectText(obj, range.start, range.end);
    else obj.selectAll();
    this.reportEditing();
    canvas.requestRenderAll();
    return true;
  }

  public stopTextEditing(): void {
    this.editingText?.exitEditing();
    this.canvas?.requestRenderAll();
  }

  private selectText(obj: Textbox, start: number, end: number): void {
    const length = obj._text.length;
    obj.selectionStart = Math.min(start, length);
    obj.selectionEnd = Math.min(end, length);
    obj._updateTextarea();
  }

  /** 编辑状态与选区始终上报（包括由 Core 触发的变化），供命令与界面判断样式作用范围 */
  private reportEditing(): void {
    const obj = this.editingText;
    const elementId = obj?.isEditing ? idOf(obj) : undefined;
    const next = obj && elementId ? { elementId, start: obj.selectionStart, end: obj.selectionEnd } : null;
    const last = this.reportedEditing;
    if (next?.elementId === last?.elementId && next?.start === last?.start && next?.end === last?.end) return;
    this.reportedEditing = next;
    for (const listener of Array.from(this.inputListeners)) listener({ type: 'text:editing', editing: next });
  }

  /** 把画布上的文字与局部样式写回文档 */
  private commitText(obj: Textbox, finished = false): void {
    const el = this.models.get(obj);
    if (!this.canvas || el?.type !== 'text' || this.objectMap.get(el.id) !== obj) return;
    const text = obj.text;
    const styles: TextStyleRange[] | undefined = fromFabricTextStyles(obj.styles, text, fromFabricCharStyle);
    const removed = finished && text === '';
    if (!removed && text === el.text && JSON.stringify(styles) === JSON.stringify(el.styles)) return;
    this.emitInput({ type: 'text:commit', id: el.id, text, styles, finished, ...resizeFromTopLeft(el, obj.width, obj.height) });
  }

  private bindTextEvents(canvas: Canvas): void {
    let release: (() => void) | null = null;
    // 输入法组字过程中不写回，避免拼音进入文档与历史
    let composing = false;

    canvas.on('text:editing:entered', ({ target }) => {
      if (!(target instanceof Textbox) || !this.models.has(target)) return;
      this.editingText = target;
      composing = false;
      const input = target.hiddenTextarea;
      if (input) {
        input.dataset.ydesignTextInput = '';
        input.addEventListener('compositionstart', () => (composing = true));
        input.addEventListener('compositionend', () => {
          composing = false;
          this.commitText(target);
        });
      }
      // 点过工具栏后焦点不在输入框，继续打字时把焦点还给文字
      const refocus = (e: KeyboardEvent) => {
        const from = e.target as HTMLElement | null;
        if (from === input || from?.closest?.('input, textarea, select, [contenteditable]')) return;
        if (from?.closest?.('button') && [' ', 'Enter', 'Tab'].includes(e.key)) return;
        input?.focus({ preventScroll: true });
      };
      window.addEventListener('keydown', refocus, true);
      release = () => window.removeEventListener('keydown', refocus, true);
      this.reportEditing();
    });

    // Fabric 在更新选区之前触发该事件，延后读取才能得到新选区
    canvas.on('text:selection:changed', () => queueMicrotask(() => this.reportEditing()));

    canvas.on('text:changed', ({ target }) => {
      if (!(target instanceof Textbox)) return;
      const el = this.models.get(target);
      if (el?.type !== 'text') return;
      this.placeText(target, el);
      if (!composing) this.commitText(target);
      queueMicrotask(() => this.reportEditing());
    });

    canvas.on('text:editing:exited', ({ target }) => {
      if (!(target instanceof Textbox)) return;
      release?.();
      release = null;
      if (this.editingText === target) this.editingText = null;
      this.reportEditing();
      const el = this.models.get(target);
      if (el) this.setLocked(target, el.locked);
      // 由 Core 触发的退出（如切换选区）正处于文档更新过程中，稍后再写回
      if (this.isApplyingFromCore) queueMicrotask(() => this.commitText(target, true));
      else this.commitText(target, true);
    });

    this.mountCleanups.push(() => release?.());
  }

  /** 字体加载完成后重新排版：Fabric 会缓存字符宽度，不清除会一直沿用后备字体的宽度 */
  private watchFonts(): void {
    const { fonts } = document;
    if (!fonts?.addEventListener) return;
    const relayout = (obj: FabricObject, parent?: GroupElement) => {
      const el = this.models.get(obj);
      if (obj instanceof Group && el?.type === 'group') {
        obj.getObjects().forEach(child => relayout(child, el));
      } else if (obj instanceof Textbox && el?.type === 'text') {
        // 上次排版可能被后备字体的单词撑宽，恢复文档宽度后再计算
        obj.set({ width: el.width });
        obj.initDimensions();
        this.placeText(obj, el, parent);
      }
      obj.set('dirty', true);
    };
    const onLoaded = (event: Event) => {
      const loaded = (event as FontFaceSetLoadEvent).fontfaces ?? [];
      if (loaded.length === 0) return;
      for (const face of loaded) cache.clearFontCache(face.family.replace(/^["']|["']$/g, ''));
      this.textSizes.clear();
      this.withCoreGuard(() => this.objectMap.forEach(obj => relayout(obj)));
      this.canvas?.requestRenderAll();
      this.emitInput({ type: 'text:layout' });
    };
    fonts.addEventListener('loadingdone', onLoaded);
    this.mountCleanups.push(() => fonts.removeEventListener('loadingdone', onLoaded));
  }
}
