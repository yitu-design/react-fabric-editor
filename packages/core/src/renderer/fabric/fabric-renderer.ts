import { ActiveSelection, Canvas, FabricImage, Group, Rect, filters, util, type FabricObject } from 'fabric';
import {
  normalizeAngle,
  type DesignElement,
  type DesignPage,
  type GroupElement,
  type ImageElement,
  type RectElement,
} from '../../models/schema';
import type { ChangeSet, Renderer, RendererCapabilities, RendererInput, Viewport } from '../types';

export interface FabricRendererOptions {
  width?: number;
  height?: number;
}

/**
 * 默认内置的 FabricRenderer（仅存在于 @ydesign/core 根入口，不被 @ydesign/core/headless 导入）。
 *
 * P2 阶段覆盖矩形的全量/增量渲染、选区同步、移动/旋转预览与提交，以及防回环保护。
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
    if (!this.canvas) return;
    this.withCoreGuard(() => {
      const workarea = this.canvas!.getObjects().find(obj => (obj as any).id === 'workarea');
      const bg = typeof page.background === 'string' ? page.background : '#ffffff';

      if (workarea) {
        // Workarea 模式：保留画板对象与视口透明背景（由外层工作区承接灰底与全视口标尺）
        for (const obj of [...this.canvas!.getObjects()]) {
          if ((obj as any).id !== 'workarea') {
            this.canvas!.remove(obj);
          }
        }
        this.objectMap.clear();
        workarea.set({ width: page.width, height: page.height, fill: bg });
        workarea.setCoords();
        if (this.canvas!.clipPath) {
          this.canvas!.clipPath.set({ width: page.width, height: page.height });
          this.canvas!.clipPath.setCoords();
        }
        this.canvas!.sendObjectToBack(workarea);
      } else {
        this.canvas!.clear();
        this.objectMap.clear();
        this.canvas!.backgroundColor = bg;
      }

      for (const el of page.children) {
        if (el.type === 'image') {
          this.mountImageAsync(el);
          continue;
        }
        const obj = this.createFabricObject(el);
        if (obj) {
          this.objectMap.set(el.id, obj);
          this.canvas!.add(obj);
        }
      }
      if (workarea) {
        this.canvas!.sendObjectToBack(workarea);
      }
      this.canvas!.requestRenderAll();
    });
  }

  public applyChanges(changeSet: ChangeSet): void {
    if (!this.canvas) return;
    this.withCoreGuard(() => {
      // 多选（ActiveSelection）内部子对象的 left/top 为相对选区中心的局部坐标。
      // 在写入全局坐标补丁或删除元素前，必须先拆开 ActiveSelection，应用完毕后再重建选区框。
      const activeObj = this.canvas!.getActiveObject();
      let activeSelectionMembers: FabricObject[] | null = null;
      const needsUnwrapSelection =
        activeObj instanceof ActiveSelection &&
        changeSet.changes.some(c => c.type === 'element:update' || c.type === 'element:remove');

      if (needsUnwrapSelection) {
        activeSelectionMembers = [...activeObj.getObjects()];
        this.canvas!.discardActiveObject();
      }

      for (const change of changeSet.changes) {
        if (change.type === 'page:replace') {
          activeSelectionMembers = null;
          this.render(change.page);
          continue;
        }
        if (change.type === 'element:add') {
          if (change.element.type === 'image') {
            this.mountImageAsync(change.element);
            continue;
          }
          const obj = this.createFabricObject(change.element);
          if (obj) {
            this.objectMap.set(change.element.id, obj);
            this.canvas!.add(obj);
          }
          continue;
        }
        if (change.type === 'element:update') {
          const obj = this.objectMap.get(change.id);
          if (obj) {
            this.applyPatchToObject(obj, change.patch);
          }
          continue;
        }
        if (change.type === 'element:remove') {
          const obj = this.objectMap.get(change.id);
          if (obj) {
            this.canvas!.remove(obj);
            this.objectMap.delete(change.id);
          }
        }
      }

      if (activeSelectionMembers) {
        const surviving = activeSelectionMembers.filter(obj => {
          const id = (obj as any).__ydesignId as string | undefined;
          return id ? this.objectMap.get(id) === obj : false;
        });
        if (surviving.length === 1) {
          this.canvas!.setActiveObject(surviving[0]);
        } else if (surviving.length > 1) {
          const nextSelection = new ActiveSelection(surviving, { canvas: this.canvas! });
          this.canvas!.setActiveObject(nextSelection);
        }
      }

      this.canvas!.requestRenderAll();
    });
  }

  public setSelection(ids: readonly string[]): void {
    if (!this.canvas) return;
    this.withCoreGuard(() => {
      if (ids.length === 0) {
        this.canvas!.discardActiveObject();
      } else if (ids.length === 1) {
        const obj = this.objectMap.get(ids[0]);
        if (obj) {
          this.canvas!.setActiveObject(obj);
        }
      } else {
        const objects = ids
          .map(id => this.objectMap.get(id))
          .filter((o): o is FabricObject => Boolean(o));
        if (objects.length > 0) {
          const selection = new ActiveSelection(objects, { canvas: this.canvas! });
          this.canvas!.setActiveObject(selection);
        }
      }
      this.canvas!.requestRenderAll();
    });
  }

  public setViewport(viewport: Viewport): void {
    if (!this.canvas) return;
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

  private createFabricObject(el: DesignElement, offsetX = 0, offsetY = 0): FabricObject | null {
    if (el.type === 'rect') {
      return this.createRect(el, offsetX, offsetY);
    }
    if (el.type === 'group') {
      return this.createGroup(el, offsetX, offsetY);
    }
    return null;
  }

  private createGroup(el: GroupElement, offsetX = 0, offsetY = 0): Group {
    const absX = offsetX + el.x;
    const absY = offsetY + el.y;
    const children = el.children
      .map(child => this.createFabricObject(child, absX, absY))
      .filter((obj): obj is FabricObject => Boolean(obj));

    const group = new Group(children, {
      left: absX + el.width / 2,
      top: absY + el.height / 2,
      originX: 'center',
      originY: 'center',
      angle: normalizeAngle(el.rotation),
      scaleX: el.scaleX,
      scaleY: el.scaleY,
      opacity: el.opacity,
      visible: el.visible,
      lockMovementX: el.locked,
      lockMovementY: el.locked,
      lockRotation: el.locked,
      lockScalingX: el.locked,
      lockScalingY: el.locked,
    });
    (group as any).__ydesignId = el.id;
    return group;
  }

  private createRect(el: RectElement, offsetX = 0, offsetY = 0): Rect {
    const rect = new Rect({
      left: offsetX + el.x + el.width / 2,
      top: offsetY + el.y + el.height / 2,
      originX: 'center',
      originY: 'center',
      width: el.width,
      height: el.height,
      angle: normalizeAngle(el.rotation),
      scaleX: el.scaleX,
      scaleY: el.scaleY,
      opacity: el.opacity,
      visible: el.visible,
      fill: typeof el.fill === 'string' ? el.fill : '#cccccc',
      stroke: typeof el.stroke === 'string' ? el.stroke : undefined,
      strokeWidth: el.strokeWidth ?? 0,
      rx: el.rx ?? 0,
      ry: el.ry ?? 0,
      lockMovementX: el.locked,
      lockMovementY: el.locked,
      lockRotation: el.locked,
      lockScalingX: el.locked,
      lockScalingY: el.locked,
    });
    (rect as any).__ydesignId = el.id;
    return rect;
  }

  private mountImageAsync(el: ImageElement): void {
    const canvas = this.canvas;
    if (!canvas) return;
    void FabricImage.fromURL(el.src, { crossOrigin: 'anonymous' }).then(img => {
      if (this.canvas !== canvas) return;
      const naturalW = img.width || el.width || 100;
      const naturalH = img.height || el.height || 100;
      const cropX = el.crop?.x ?? 0;
      const cropY = el.crop?.y ?? 0;
      const cropW = el.crop?.width ?? naturalW;
      const cropH = el.crop?.height ?? naturalH;
      img.set({
        cropX,
        cropY,
        width: cropW,
        height: cropH,
        left: el.x + el.width / 2,
        top: el.y + el.height / 2,
        originX: 'center',
        originY: 'center',
        scaleX: (el.width / cropW) * el.scaleX,
        scaleY: (el.height / cropH) * el.scaleY,
        angle: normalizeAngle(el.rotation),
        opacity: el.opacity,
        visible: el.visible,
        stroke: typeof el.stroke === 'string' ? el.stroke : undefined,
        strokeWidth: el.strokeWidth ?? 0,
        lockMovementX: el.locked,
        lockMovementY: el.locked,
        lockRotation: el.locked,
        lockScalingX: el.locked,
        lockScalingY: el.locked,
      });
      (img as any).__ydesignId = el.id;
      this.applyFiltersToImage(img, el.filters);
      this.withCoreGuard(() => {
        const old = this.objectMap.get(el.id);
        if (old) canvas.remove(old);
        this.objectMap.set(el.id, img);
        canvas.add(img);
        canvas.requestRenderAll();
      });
    });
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

  private applyPatchToObject(obj: FabricObject, patch: Partial<DesignElement>): void {
    if (patch.width !== undefined && !(obj instanceof FabricImage)) obj.set('width', patch.width);
    if (patch.height !== undefined && !(obj instanceof FabricImage)) obj.set('height', patch.height);
    if (patch.rotation !== undefined) obj.set('angle', normalizeAngle(patch.rotation));
    if (patch.scaleX !== undefined && !(obj instanceof FabricImage)) obj.set('scaleX', patch.scaleX);
    if (patch.scaleY !== undefined && !(obj instanceof FabricImage)) obj.set('scaleY', patch.scaleY);
    if (patch.opacity !== undefined) obj.set('opacity', patch.opacity);
    if (patch.visible !== undefined) obj.set('visible', patch.visible);
    if (patch.locked !== undefined) {
      obj.set({
        lockMovementX: patch.locked,
        lockMovementY: patch.locked,
        lockRotation: patch.locked,
        lockScalingX: patch.locked,
        lockScalingY: patch.locked,
      });
    }
    if ('fill' in patch && typeof (patch as Partial<RectElement>).fill === 'string') {
      obj.set('fill', (patch as Partial<RectElement>).fill);
    }
    if ('stroke' in patch) {
      obj.set('stroke', typeof (patch as any).stroke === 'string' ? (patch as any).stroke : undefined);
    }
    if ('strokeWidth' in patch && typeof (patch as any).strokeWidth === 'number') {
      obj.set('strokeWidth', (patch as any).strokeWidth);
    }
    if ('crop' in patch && obj instanceof FabricImage) {
      const crop = (patch as Partial<ImageElement>).crop;
      const el = obj.getElement?.() as HTMLImageElement | undefined;
      const naturalW = el?.naturalWidth || obj.width || 100;
      const naturalH = el?.naturalHeight || obj.height || 100;
      const nextCropX = crop?.x ?? 0;
      const nextCropY = crop?.y ?? 0;
      const nextCropW = crop?.width ?? naturalW;
      const nextCropH = crop?.height ?? naturalH;
      obj.set({
        cropX: nextCropX,
        cropY: nextCropY,
        width: nextCropW,
        height: nextCropH,
      });
      if (patch.width !== undefined) obj.set('scaleX', patch.width / nextCropW);
      if (patch.height !== undefined) obj.set('scaleY', patch.height / nextCropH);
    } else if (obj instanceof FabricImage) {
      if (patch.width !== undefined && obj.width) obj.set('scaleX', patch.width / obj.width);
      if (patch.height !== undefined && obj.height) obj.set('scaleY', patch.height / obj.height);
    }
    if ('filters' in patch && obj instanceof FabricImage) {
      this.applyFiltersToImage(obj, (patch as Partial<ImageElement>).filters);
    }
    // 统一按当前视觉宽高（含 scaleX/scaleY）换算中心坐标，避免图片与缩放元素对齐偏移
    const visualWidth = obj.getScaledWidth();
    const visualHeight = obj.getScaledHeight();
    if (patch.x !== undefined) obj.set('left', patch.x + visualWidth / 2);
    if (patch.y !== undefined) obj.set('top', patch.y + visualHeight / 2);
    obj.setCoords();
  }

  private readTransformFromObject(obj: FabricObject) {
    const id = (obj as any).__ydesignId as string | undefined;
    if (!id) return null;
    const width = obj.getScaledWidth();
    const height = obj.getScaledHeight();
    return {
      id,
      x: (obj.left ?? 0) - width / 2,
      y: (obj.top ?? 0) - height / 2,
      width,
      height,
      rotation: normalizeAngle(obj.angle ?? 0),
    };
  }

  private readTransformsFromTarget(target: FabricObject) {
    if (target instanceof ActiveSelection) {
      const groupMatrix = target.calcTransformMatrix();
      const groupScaleX = target.scaleX ?? 1;
      const groupScaleY = target.scaleY ?? 1;
      const groupAngle = target.angle ?? 0;
      const updates: Array<{ id: string; x: number; y: number; width: number; height: number; rotation: number }> = [];
      for (const child of target.getObjects()) {
        const id = (child as any).__ydesignId as string | undefined;
        if (!id) continue;
        const globalCenter = util.transformPoint(child.getCenterPoint(), groupMatrix);
        const width = child.getScaledWidth() * groupScaleX;
        const height = child.getScaledHeight() * groupScaleY;
        updates.push({
          id,
          x: globalCenter.x - width / 2,
          y: globalCenter.y - height / 2,
          width,
          height,
          rotation: normalizeAngle((child.angle ?? 0) + groupAngle),
        });
      }
      return updates;
    }
    const single = this.readTransformFromObject(target);
    return single ? [single] : [];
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
    const readSelectionIds = (): string[] => {
      return canvas
        .getActiveObjects()
        .map(obj => (obj as any).__ydesignId as string | undefined)
        .filter((id): id is string => Boolean(id));
    };

    canvas.on('selection:created', () => {
      this.emitInput({ type: 'selection:change', ids: readSelectionIds() });
    });
    canvas.on('selection:updated', () => {
      this.emitInput({ type: 'selection:change', ids: readSelectionIds() });
    });
    canvas.on('selection:cleared', () => {
      this.emitInput({ type: 'selection:change', ids: [] });
    });

    const flushPreview = () => {
      this.previewRafId = null;
      const target = this.pendingPreviewTarget;
      this.pendingPreviewTarget = null;
      if (!target || (target as any).__ydesignCropping) return;
      const updates = this.readTransformsFromTarget(target);
      if (updates.length > 0) {
        this.emitInput({ type: 'transform:preview', updates });
      }
    };

    const schedulePreview = (target?: FabricObject) => {
      if (!target || (target as any).__ydesignCropping) return;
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
    canvas.on('object:scaling', e => schedulePreview(e.target));
    canvas.on('object:rotating', e => schedulePreview(e.target));
    canvas.on('object:modified', e => {
      this.cancelPendingPreview();
      if (!e.target || (e.target as any).__ydesignCropping) return;
      const updates = this.readTransformsFromTarget(e.target);
      if (updates.length > 0) {
        this.emitInput({ type: 'transform:commit', updates });
      }
    });
  }
}
