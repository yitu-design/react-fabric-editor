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
  filters,
  util,
  type FabricObject,
  type TMat2D,
} from 'fabric';
import { resolveExportDimensions, scaleCropForOriginal } from '../../models/export';
import { roundGeometry } from '../../models/geometry';
import { gradientToFabricOptions, normalizePaint, paintHasAlpha } from '../../models/paint';
import { getPolygonPoints, getStarPoints } from '../../models/shapes';
import type { Paint } from '../../models/schema';
import {
  GEOMETRY_EPSILON,
  normalizeAngle,
  type DesignElement,
  type DesignPage,
  type GroupElement,
  type ImageElement,
  type ShapeElement,
} from '../../models/schema';
import { LineObject } from './line-object';
import { PARAM_ACTION } from './param-control';
import type { ChangeSet, ExportImageOptions, ExportOptions, Renderer, RendererCapabilities, RendererInput, TransformUpdate, Viewport } from '../types';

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
  return typeof normalized === 'string' ? normalized : new Gradient(gradientToFabricOptions(normalized) as any);
}
/** 当前版本尚未渲染的元素类型（含组内），导出时用于提示而不是静默缺失 */
function listUnrendered(elements: readonly DesignElement[]): string[] {
  return elements.flatMap(el =>
    el.type === 'group' ? listUnrendered(el.children) : el.type === 'unknown' ? [el.originalType] : []
  );
}

const collectImages = (objects: readonly FabricObject[]): FabricImage[] =>
  objects.flatMap(obj => (obj instanceof Group ? collectImages(obj.getObjects()) : obj instanceof FabricImage ? [obj] : []));

/**
 * Fabric 的对象缓存有尺寸上限，大倍率导出时会先画小图再放大而发糊，导出时直接绘制。
 * 半透明或带投影的组仍需缓存，否则子元素会各自叠加透明度和投影。
 */
function disableLeafCache(obj: FabricObject): void {
  if (obj instanceof Group) {
    obj.getObjects().forEach(disableLeafCache);
    if (obj.opacity < 1 || obj.shadow) return;
  }
  obj.objectCaching = false;
}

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
      this.syncSelectionLock();
      return;
    }
    canvas.discardActiveObject();
    if (objects.length === 1) canvas.setActiveObject(objects[0]);
    else if (objects.length > 1) canvas.setActiveObject(new ActiveSelection(objects, { canvas }));
    this.syncSelectionLock();
  }

  /** 多选中含锁定元素时，整个选区不可拖拽变换 */
  private syncSelectionLock(): void {
    const active = this.canvas?.getActiveObject();
    if (!(active instanceof ActiveSelection)) return;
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
    return this.withExportCanvas(page, options, async canvas => {
      // JPEG 没有透明通道，不铺底会变成黑色
      if (format === 'jpeg') {
        canvas.insertAt(0, new Rect({ originX: 'left', originY: 'top', left: 0, top: 0, width: page.width, height: page.height, strokeWidth: 0, fill: '#ffffff' }));
      }
      const output = canvas.toCanvasElement(dims.multiplier);
      try {
        return await new Promise<Blob>((resolve, reject) => {
          output.toBlob(
            result => (result ? resolve(result) : reject(new Error(`导出失败：浏览器无法生成 ${output.width} × ${output.height} 的图片，请降低倍率`))),
            `image/${format}`,
            options.quality ?? 1
          );
        });
      } finally {
        // 立即释放位图内存，不等垃圾回收
        output.width = output.height = 0;
      }
    });
  }

  public async exportSVG(page: DesignPage, options: ExportOptions = {}): Promise<string> {
    return this.withExportCanvas(page, options, async canvas =>
      canvas.toSVG({
        viewBox: { x: 0, y: 0, width: page.width, height: page.height },
        width: String(page.width),
        height: String(page.height),
      })
    );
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
    const resolvedChildren = await this.resolveExportElements(page.children, options.ignoreMissingImages);
    const objects = resolvedChildren
      .map(el => this.createObject(el))
      .filter((obj): obj is FabricObject => Boolean(obj));
    const skipped = listUnrendered(page.children);
    if (skipped.length > 0) console.warn(`[ydesign] 以下元素类型暂不支持渲染，未包含在导出结果中：${skipped.join('、')}`);

    const failed = (await Promise.all(collectImages(objects).map(img => (img as any).__ydesignReady as Promise<string | null>))).filter(Boolean);
    if (failed.length > 0 && !options.ignoreMissingImages) {
      throw new Error(`有 ${failed.length} 张图片加载失败，已停止导出`);
    }
    objects.forEach(disableLeafCache);

    const canvas = new StaticCanvas(undefined, { width: page.width, height: page.height, enableRetinaScaling: false, renderOnAddRemove: false });
    try {
      const background = new Rect({ originX: 'left', originY: 'top', left: 0, top: 0, width: page.width, height: page.height, strokeWidth: 0, fill: toFabricFill(page.background, '#ffffff'), objectCaching: false });
      canvas.add(background, ...objects);
      return await run(canvas);
    } finally {
      await canvas.dispose();
    }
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
    } else if (el.type === 'shape') {
      obj = this.createShape(el);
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
    this.setLocked(obj, el.locked);

    if (el.type === 'rect' || el.type === 'shape' || el.type === 'image' || el.type === 'line' || el.type === 'text') {
      const strokeWidth = el.strokeWidth ?? 0;
      obj.set({
        stroke: el.stroke ? (toFabricFill(el.stroke, '#000000') as any) : undefined,
        strokeWidth,
        strokeDashArray: 'strokeDash' in el ? (el.strokeDash?.map(n => n * strokeWidth) ?? null) : null,
        // 缩放过程中描边保持文档中的粗细
        strokeUniform: true,
      });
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
    if (obj instanceof Textbox && el.type === 'text') {
      obj.set({
        text: el.text,
        fontFamily: el.fontFamily,
        fontSize: el.fontSize,
        fill: toFabricFill(el.fill, '#111827'),
        fontWeight: el.fontWeight ?? 'normal',
        fontStyle: el.fontStyle ?? 'normal',
        underline: el.underline ?? false,
        linethrough: el.linethrough ?? false,
        charSpacing: el.charSpacing ?? 0,
        textAlign: el.textAlign ?? 'left',
        lineHeight: el.lineHeight ?? 1.2,
        editable: !el.locked,
        ...(el.styles ? { styles: el.styles as any } : {}),
      });
    }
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
    }

    // 裁剪过程中几何由裁剪插件接管，结束后以完整补丁写回
    if (isCropping(obj)) return;

    obj.set({
      originX: 'center',
      originY: 'center',
      left: el.x + el.width / 2 - (parent ? parent.width / 2 : 0),
      top: el.y + el.height / 2 - (parent ? parent.height / 2 : 0),
      angle: normalizeAngle(el.rotation),
      skewX: 0,
      skewY: 0,
      flipX: el.flipX ?? false,
      flipY: el.flipY ?? false,
    });
    if (obj instanceof FabricImage && el.type === 'image') {
      this.syncImageSize(obj, el);
    } else if (el.type === 'shape') {
      this.syncShapeSize(obj, el);
    } else if (obj instanceof Textbox && el.type === 'text') {
      obj.set({ width: el.width, scaleX: el.scaleX, scaleY: el.scaleY });
      obj.initDimensions();
      // Textbox 的高度由排版内容决定，保持左上角与文档 (x, y) 对齐
      obj.set({
        left: el.x + el.width / 2 - (parent ? parent.width / 2 : 0),
        top: el.y + obj.height / 2 - (parent ? parent.height / 2 : 0),
      });
    } else {
      obj.set({ width: el.width, height: el.height, scaleX: el.scaleX, scaleY: el.scaleY });
    }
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
      if (el?.type !== 'rect' || !(el.rx || el.ry)) continue;
      const scaling = obj.getObjectScaling();
      obj.set({ rx: (el.rx ?? 0) * el.scaleX / scaling.x, ry: (el.ry ?? 0) * el.scaleY / scaling.y });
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
    });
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
    if (el?.type === 'image' && !isCropping(img)) this.syncImageSize(img, el);
    img.set('dirty', true);
    img.group?.set('dirty', true);
    img.setCoords();
    this.canvas?.requestRenderAll();
  }

  private applyFiltersToImage(img: FabricImage, specs?: ReadonlyArray<Record<string, unknown>>): void {
    if (!specs || specs.length === 0) {
      img.filters = [];
      img.applyFilters();
      return;
    }
    const built: any[] = [];
    for (const spec of specs) {
      if (spec.type === 'Grayscale') built.push(new filters.Grayscale());
      else if (spec.type === 'Sepia') built.push(new filters.Sepia());
      else if (spec.type === 'Blur') built.push(new filters.Blur({ blur: Number(spec.blur ?? 0.3) }));
    }
    img.filters = built;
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
    const { angle, scaleX, scaleY } = util.qrDecompose(matrix);
    const mirrored = scaleY < 0;

    const update: TransformUpdate = { id: el.id, x: 0, y: 0, rotation: normalizeAngle(roundGeometry(angle)) };
    const visualW = obj.width * Math.abs(scaleX);
    const visualH = obj.height * Math.abs(scaleY);
    let { width, height } = el;
    if (el.type === 'group') {
      if (Math.abs(visualW - width * el.scaleX) > GEOMETRY_EPSILON) update.scaleX = Math.abs(scaleX);
      if (Math.abs(visualH - height * el.scaleY) > GEOMETRY_EPSILON) update.scaleY = Math.abs(scaleY);
    } else if (
      Math.abs(visualW - width * el.scaleX) > GEOMETRY_EPSILON ||
      Math.abs(visualH - height * el.scaleY) > GEOMETRY_EPSILON
    ) {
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
      this.syncSelectionLock();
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

    canvas.on('object:moving', e => schedulePreview(e.target));
    canvas.on('object:scaling', e => {
      this.keepCornerRadius(e.target);
      schedulePreview(e.target);
    });
    canvas.on('object:rotating', e => schedulePreview(e.target));
    canvas.on('object:resizing', e => schedulePreview(e.target));
    canvas.on('text:editing:exited', ({ target }) => {
      if (!(target instanceof Textbox)) return;
      const el = this.models.get(target);
      if (!el || el.type !== 'text') return;
      const width = roundGeometry(target.width);
      const height = roundGeometry(target.height);
      const x = roundGeometry(target.left - width / 2);
      const y = roundGeometry(target.top - height / 2);
      if (target.text !== el.text || Math.abs(height - el.height) > GEOMETRY_EPSILON || Math.abs(width - el.width) > GEOMETRY_EPSILON) {
        this.emitInput({ type: 'text:commit', id: el.id, text: target.text, x, y, width, height });
      }
    });
    canvas.on('object:modified', e => {
      this.cancelPendingPreview();
      // 参数控制点（圆角、内径）不改变几何，由对应插件以命令写回
      if (!e.target || isCropping(e.target) || e.action === PARAM_ACTION) return;
      const updates = this.readTransforms(e.target);
      if (updates.length > 0) {
        this.emitInput({ type: 'transform:commit', updates });
      }
    });
  }
}
