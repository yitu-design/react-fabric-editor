import type { EditorConfig } from '../../common/interfaces';
import type { EditorPlugin } from '../../plugin/types';
import { FabricImage, Gradient, InteractiveFabricObject, Point, util, type FabricObject } from 'fabric';
import { gradientToFabricOptions, normalizePaint } from '../../models/paint';
import type { Paint } from '../../models/schema';
import { createImageCroppingControls } from 'fabric/extensions';
import { DEFAULT_CONTROL_THEME } from '../../handlers/CustomHandler';
import { defineFabricPlugin } from '../../renderer/fabric/fabric-plugin';
import type { FabricRenderer } from '../../renderer/fabric/fabric-renderer';
import { createMaskPath2D, paintImageStroke } from '../../renderer/fabric/image-mask';
import AlignmentHandler from '../../handlers/AlignmentHandler';
import CustomHandler from '../../handlers/CustomHandler';
import EventHandler from '../../handlers/EventHandler';
import GuidelinesHandler from '../../handlers/GuidelinesHandler';
import HistoryHandler from '../../handlers/HistoryHandler';
import HotkeyHandler from '../../handlers/HotkeyHandler';
import ImageCropHandler from '../../handlers/ImageCropHandler';
import ImageFiltersHandler from '../../handlers/ImageFiltersHandler';
import ImageStrokeHandler from '../../handlers/ImageStrokeHandler';
import InpaintHandler from '../../handlers/InpaintHandler';
import LayerHandler from '../../handlers/LayerHandler';
import LockHandler from '../../handlers/LockHandler';
import ObjectsHandler from '../../handlers/ObjectsHandler';
import RendererHandler from '../../handlers/RendererHandler';
import ResizeHandler from '../../handlers/ResizeHandler';
import RulerHandler from '../../handlers/RulerHandler';
import SceneHandler from '../../handlers/SceneHandler';
import WorkareaHandler from '../../handlers/WorkareaHandler';
import ZoomHandler from '../../handlers/ZoomHandler';
import { getOrCreateFabricHandlerRuntime } from './runtime';

type HandlerConstructor = new (props: any) => any;

/** 文档背景 Paint -> WorkareaHandler 配置可用的值（纯色字符串或 Fabric 渐变选项对象） */
function toWorkareaBackground(paint: Paint): string | Record<string, unknown> {
  const normalized = normalizePaint(paint, '#ffffff');
  return typeof normalized === 'string' ? normalized : gradientToFabricOptions(normalized);
}

/** 文档背景 Paint -> Fabric 填充值 */
function toFabricBackground(paint: Paint): string | Gradient<string, any> {
  const normalized = normalizePaint(paint, '#ffffff');
  return typeof normalized === 'string' ? normalized : new Gradient(gradientToFabricOptions(normalized) as any);
}

function createHandlerPlugin(options: {
  name: string;
  handlerKey: string;
  HandlerClass: HandlerConstructor;
  dependencies?: readonly string[];
  config?: Partial<EditorConfig>;
}): EditorPlugin {
  return defineFabricPlugin({
    name: options.name,
    dependencies: options.dependencies,
    setup(ctx, renderer) {
      // 注册获取该 Handler 实例的统一命令，方便业务层或工具栏按需调用
      ctx.registerCommand(`get:${options.name}`, () => {
        const canvas = renderer.getCanvas();
        if (!canvas) return null;
        return getOrCreateFabricHandlerRuntime(renderer, canvas, options.config).handlers[options.handlerKey] ?? null;
      });
    },
    setupCanvas(canvas, ctx, renderer) {
      const state = ctx.getState();
      const activePage =
        state.document.pages.find(p => p.id === state.session.activePageId) ?? state.document.pages[0];
      const mergedConfig: Partial<EditorConfig> = activePage
        ? {
            ...options.config,
            workareaConfig: {
              width: activePage.width,
              height: activePage.height,
              background: toWorkareaBackground(activePage.background),
              ...options.config?.workareaConfig,
            },
          }
        : options.config ?? {};

      const runtime = getOrCreateFabricHandlerRuntime(renderer, canvas, mergedConfig);
      const instance = new options.HandlerClass({
        canvas,
        config: runtime.config,
        editor: runtime.editorProxy,
        state: runtime.state,
      });
      runtime.handlers[options.handlerKey] = instance;

      return () => {
        if (typeof instance.destroy === 'function') {
          instance.destroy();
        }
        if (runtime.handlers[options.handlerKey] === instance) {
          delete runtime.handlers[options.handlerKey];
        }
      };
    },
  });
}

// --- 画布与视图类 Fabric 插件 ---
export const createWorkareaPlugin = (config?: Partial<EditorConfig>): EditorPlugin =>
  defineFabricPlugin({
    name: 'fabric-workarea',
    setup(ctx, renderer) {
      ctx.registerCommand('get:fabric-workarea', () => {
        const canvas = renderer.getCanvas();
        if (!canvas) return null;
        return getOrCreateFabricHandlerRuntime(renderer, canvas, config).handlers.workareaHandler ?? null;
      });
    },
    setupCanvas(canvas, ctx, renderer) {
      const state = ctx.getState();
      const activePage =
        state.document.pages.find(p => p.id === state.session.activePageId) ?? state.document.pages[0];
      const mergedConfig: Partial<EditorConfig> = activePage
        ? {
            ...config,
            workareaConfig: {
              width: activePage.width,
              height: activePage.height,
              background: toWorkareaBackground(activePage.background),
              ...config?.workareaConfig,
            },
          }
        : config ?? {};

      const runtime = getOrCreateFabricHandlerRuntime(renderer, canvas, mergedConfig);
      const instance = new WorkareaHandler({
        canvas: canvas as any,
        config: runtime.config,
        editor: runtime.editorProxy as any,
        state: runtime.state,
      });
      runtime.handlers.workareaHandler = instance;

      let lastWidth = activePage?.width ?? runtime.config.workareaConfig.width;
      let lastHeight = activePage?.height ?? runtime.config.workareaConfig.height;
      let lastBackground = JSON.stringify(activePage?.background ?? '#ffffff');

      const syncWorkareaSize = () => {
        const nextState = ctx.getState();
        const page =
          nextState.document.pages.find(p => p.id === nextState.session.activePageId) ?? nextState.document.pages[0];
        if (!page) return;
        const backgroundKey = JSON.stringify(page.background);
        const resized = page.width !== lastWidth || page.height !== lastHeight;
        if (resized || backgroundKey !== lastBackground) {
          lastWidth = page.width;
          lastHeight = page.height;
          lastBackground = backgroundKey;
          const fill = toFabricBackground(page.background);
          (instance as any).config.workareaConfig = {
            ...(instance as any).config.workareaConfig,
            background: toWorkareaBackground(page.background),
          };
          instance.workarea?.set({ width: page.width, height: page.height, fill });
          instance.workarea?.setCoords();
          // 只有尺寸变化才重新适配视口，改背景不应重置用户的缩放和位置
          if (resized) instance.auto();
        }
      };

      const offDoc = ctx.on('document:changed', syncWorkareaSize);
      const offPage = ctx.on('page:changed', syncWorkareaSize);

      return () => {
        offDoc();
        offPage();
        instance.destroy();
        if (runtime.handlers.workareaHandler === instance) {
          delete runtime.handlers.workareaHandler;
        }
      };
    },
  });

export const createZoomPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-zoom', handlerKey: 'zoomHandler', HandlerClass: ZoomHandler, config });

export const createResizePlugin = (config?: Partial<EditorConfig>): EditorPlugin =>
  defineFabricPlugin({
    name: 'fabric-resize',
    dependencies: ['fabric-workarea'],
    setup(ctx, renderer) {
      ctx.registerCommand('get:fabric-resize', () => {
        const canvas = renderer.getCanvas();
        if (!canvas) return null;
        return getOrCreateFabricHandlerRuntime(renderer, canvas, config).handlers.resizeHandler ?? null;
      });
    },
    setupCanvas(canvas, ctx, renderer) {
      const runtime = getOrCreateFabricHandlerRuntime(renderer, canvas, config);
      const instance = new ResizeHandler({
        canvas: canvas as any,
        config: runtime.config,
        editor: runtime.editorProxy as any,
        state: runtime.state,
      });
      runtime.handlers.resizeHandler = instance;

      // 仅在拖拽四边控制条结束后，将最新的 workarea 尺寸写回 Core 文档（避免拖拽每帧触发 auto() 打架，且历史只记一条）
      const onWorkareaChanged = (payload: any) => {
        if (instance.isDragging) return;
        if (payload?.action !== 'workarea:resize' || !payload?.target) return;
        const width = Math.round(payload.target.width);
        const height = Math.round(payload.target.height);
        const state = ctx.getState();
        const page = state.document.pages.find(p => p.id === state.session.activePageId);
        if (page && (page.width !== width || page.height !== height)) {
          ctx.executeCommand?.('updatePage', { width, height });
        }
      };
      runtime.events.on('workarea:changed', onWorkareaChanged);

      return () => {
        runtime.events.off('workarea:changed', onWorkareaChanged);
        instance.destroy();
        if (runtime.handlers.resizeHandler === instance) {
          delete runtime.handlers.resizeHandler;
        }
      };
    },
  });

export const createRulerPlugin = (config?: Partial<EditorConfig>) =>
  defineFabricPlugin({
    name: 'fabric-ruler',
    setup(ctx, renderer) {
      ctx.registerCommand('get:fabric-ruler', () => {
        const canvas = renderer.getCanvas();
        if (!canvas) return null;
        return getOrCreateFabricHandlerRuntime(renderer, canvas, config).handlers.rulerHandler ?? null;
      });
    },
    setupCanvas(canvas, _ctx, renderer) {
      const runtime = getOrCreateFabricHandlerRuntime(renderer, canvas, config);
      const instance = new RulerHandler({
        canvas: canvas as any,
        config: runtime.config,
        editor: runtime.editorProxy as any,
        state: runtime.state,
      });
      runtime.handlers.rulerHandler = instance;
      // 插件注册并挂载后默认启用标尺绘制
      instance.enable();

      return () => {
        instance.disable();
        if (typeof (instance as any).destroy === 'function') {
          (instance as any).destroy();
        }
        if (runtime.handlers.rulerHandler === instance) {
          delete runtime.handlers.rulerHandler;
        }
      };
    },
  });

export const createGuidelinesPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-guidelines', handlerKey: 'guidelinesHandler', HandlerClass: GuidelinesHandler, config });

// --- 元素操作类 Fabric 插件 ---
export const createCustomPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-custom', handlerKey: 'customHandler', HandlerClass: CustomHandler, config });

export const createObjectsPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-objects', handlerKey: 'objectsHandler', HandlerClass: ObjectsHandler, config });

export const createLayerPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-layer', handlerKey: 'layerHandler', HandlerClass: LayerHandler, config });

export const createAlignmentPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-alignment', handlerKey: 'alignmentHandler', HandlerClass: AlignmentHandler, config });

export const createLockPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-lock', handlerKey: 'lockHandler', HandlerClass: LockHandler, config });

// --- 媒资与图像处理类 Fabric 插件 ---
/**
 * 基于 Fabric.js v7 官方 `fabric/extensions`（`createImageCroppingControls`）的原地图片裁剪插件：
 * - 不使用带内置 mousedblclick 冲突的演示函数 enterCropMode，直接管理 controls / ghost / pan 生命周期
 * - 全程原地操作同一个 FabricImage，零克隆、零删图、零重建
 * - 支持按钮、双击图片、点击空白、按 Enter/Escape 进入/退出裁剪，并实时向 UI 派发 `crop:changed`
 * - 退出裁剪时将最新裁剪窗与显示尺寸写回 Headless Core 文档（支持 ⌘Z 撤销/重做），并保持原对象选中
 */
export const createImageCropPlugin = (config?: Partial<EditorConfig>): EditorPlugin =>
  defineFabricPlugin({
    name: 'fabric-image-crop',
    setup(ctx, renderer) {
      let activeCrop: {
        img: FabricImage;
        elementId: string;
        prevControls: FabricImage['controls'];
        prevPadding: number;
        prevCornerStyle: 'rect' | 'circle';
        prevBorderColor: string;
        prevCornerColor: string;
        prevCornerStrokeColor: string;
      } | null = null;

      // 半透明整图始终完整可见（ctx 处于对象局部坐标系）；有蒙版时，随后绘制的裁剪内容只显示在形状内。
      // 每次绘制都读取文档中的蒙版并按当前裁剪框生成，拖动、平移或更换蒙版时形状都实时贴合
      const renderGhostImage = function (this: FabricImage, { ctx: ctx2d }: { ctx: CanvasRenderingContext2D }) {
        const element = (this as any)._element as HTMLImageElement | undefined;
        if (!element || !ctx2d) return;
        const ghostX = -this.width / 2 - (this.cropX || 0);
        const ghostY = -this.height / 2 - (this.cropY || 0);
        const alpha = ctx2d.globalAlpha;
        const { shadowColor } = ctx2d;
        ctx2d.shadowColor = 'transparent';
        ctx2d.globalAlpha *= 0.5;
        ctx2d.drawImage(element, ghostX, ghostY);
        ctx2d.strokeStyle = this.borderColor;
        ctx2d.lineWidth = this.borderScaleFactor / (this.scaleX || 1);
        ctx2d.strokeRect(ghostX, ghostY, element.width, element.height);
        ctx2d.globalAlpha = alpha;
        ctx2d.shadowColor = shadowColor;

        const model = renderer.getElement(this);
        if (model?.type !== 'image' || !model.mask) return;
        const shape = createMaskPath2D(model.mask, this.width, this.height);
        paintImageStroke(ctx2d, this, model);
        // 内半边会被图片盖住，线宽加倍后露出的外半边与裁剪框边线同粗
        ctx2d.lineWidth *= 2;
        ctx2d.stroke(shape);
        // 由 Fabric 绘制完该对象后的 ctx.restore() 解除
        ctx2d.clip(shape);
      };

      // 官方原版拖拽平移裁剪窗口（保持外框不动，移动 cropX/cropY）
      const cropPanMoveHandler = ({ transform }: any) => {
        if (!transform) return;
        const { target, original } = transform;
        const fabricImage = target as FabricImage;
        const element = (fabricImage as any)._element as HTMLImageElement | undefined;
        if (!element) return;
        const p = new Point(target.left - original.left, target.top - original.top).transform(
          util.invertTransform(util.createRotateMatrix({ angle: fabricImage.getTotalAngle() }))
        );
        let cropX = (original.cropX ?? 0) - (p.x / (fabricImage.scaleX || 1)) * (fabricImage.flipX ? -1 : 1);
        let cropY = (original.cropY ?? 0) - (p.y / (fabricImage.scaleY || 1)) * (fabricImage.flipY ? -1 : 1);
        const { width, height } = fabricImage;
        if (cropX < 0) cropX = 0;
        if (cropY < 0) cropY = 0;
        if (cropX + width > element.width) cropX = Math.max(0, element.width - width);
        if (cropY + height > element.height) cropY = Math.max(0, element.height - height);
        fabricImage.cropX = cropX;
        fabricImage.cropY = cropY;
        fabricImage.left = original.left;
        fabricImage.top = original.top;
      };

      /** 恢复普通控件并退出裁剪态，不写文档 */
      const leaveCrop = () => {
        if (!activeCrop) return null;
        const {
          img,
          elementId,
          prevControls,
          prevPadding,
          prevCornerStyle,
          prevBorderColor,
          prevCornerColor,
          prevCornerStrokeColor,
        } = activeCrop;
        activeCrop = null;

        delete (img as any).__ydesignCropping;
        img.off('moving', cropPanMoveHandler);
        img.off('before:render', renderGhostImage as any);
        img.controls = prevControls;
        img.padding = prevPadding;
        img.set({
          cornerStyle: prevCornerStyle,
          borderColor: prevBorderColor,
          cornerColor: prevCornerColor,
          cornerStrokeColor: prevCornerStrokeColor,
        });
        img.setCoords();

        const canvas = renderer.getCanvas();
        if (canvas) {
          const runtime = getOrCreateFabricHandlerRuntime(renderer, canvas, config);
          runtime.handlers.guidelinesHandler?.enable?.();
          canvas.setActiveObject(img);
          canvas.requestRenderAll();
        }
        return { img, elementId };
      };

      /** 放弃本次裁剪：按文档还原图片，不产生历史。裁剪期间通过其他命令做的修改保留 */
      const cancelCrop = () => {
        const left = leaveCrop();
        if (!left) return false;
        renderer.refreshObject(left.img);
        ctx.select([left.elementId]);
        ctx.setOverlay({ croppingElementId: null });
        return true;
      };

      const finishCrop = () => {
        const left = leaveCrop();
        if (!left) return false;
        const { img, elementId } = left;
        const displayW = Math.max(1, Math.round((img.width || 1) * (img.scaleX || 1)));
        const displayH = Math.max(1, Math.round((img.height || 1) * (img.scaleY || 1)));
        const center = img.getCenterPoint();
        ctx.transaction(tx => {
          tx.updateElement(elementId, {
            x: Math.round(center.x - displayW / 2),
            y: Math.round(center.y - displayH / 2),
            width: displayW,
            height: displayH,
            scaleX: 1,
            scaleY: 1,
            crop: {
              x: Math.round(img.cropX || 0),
              y: Math.round(img.cropY || 0),
              width: Math.round(img.width || displayW),
              height: Math.round(img.height || displayH),
            },
          } as any);
        });
        // 裁剪结果与原来相同时文档不会变化，仍需恢复蒙版
        renderer.refreshObject(img);
        ctx.select([elementId]);
        ctx.setOverlay({ croppingElementId: null });
        return true;
      };

      const startCrop = (targetId?: string) => {
        const canvas = renderer.getCanvas();
        if (!canvas) return false;
        if (activeCrop) {
          if (!targetId || activeCrop.elementId === targetId) return true;
          finishCrop();
        }

        const obj = targetId
          ? canvas.getObjects().find(o => (o as any).__ydesignId === targetId)
          : canvas.getActiveObject();
        if (!(obj instanceof FabricImage)) return false;
        // 图片仍在加载时没有真实像素尺寸，不能裁剪
        if ((obj as any).__ydesignLoading) return false;

        const elementId = (obj as any).__ydesignId as string | undefined;
        if (!elementId) return false;

        const runtime = getOrCreateFabricHandlerRuntime(renderer, canvas, config);
        runtime.handlers.guidelinesHandler?.disable?.();

        activeCrop = {
          img: obj,
          elementId,
          prevControls: obj.controls,
          prevPadding: obj.padding,
          prevCornerStyle: obj.cornerStyle,
          prevBorderColor: obj.borderColor,
          prevCornerColor: obj.cornerColor,
          prevCornerStrokeColor: obj.cornerStrokeColor,
        };

        (obj as any).__ydesignCropping = true;
        // 蒙版会连同半透明整图一起切掉，裁剪期间改由 renderGhostImage 绘制，结束时按文档重建
        obj.clipPath = undefined;
        obj.padding = 0;
        // 统一继承 CustomHandler / InteractiveFabricObject.ownDefaults 的主题风格配置
        const controlDefaults = InteractiveFabricObject.ownDefaults;
        obj.set({
          cornerStyle: controlDefaults.cornerStyle ?? DEFAULT_CONTROL_THEME.cornerStyle,
          borderColor: controlDefaults.borderColor ?? DEFAULT_CONTROL_THEME.borderColor,
          cornerColor: controlDefaults.cornerColor ?? DEFAULT_CONTROL_THEME.cornerColor,
          cornerStrokeColor: controlDefaults.cornerStrokeColor ?? DEFAULT_CONTROL_THEME.cornerStrokeColor,
        });
        obj.controls = createImageCroppingControls();
        obj.on('moving', cropPanMoveHandler);
        obj.on('before:render', renderGhostImage as any);
        obj.setCoords();
        canvas.setActiveObject(obj);
        canvas.requestRenderAll();
        ctx.setOverlay({ croppingElementId: elementId });
        return true;
      };

      const resetCrop = (targetId?: string) => {
        if (activeCrop) finishCrop();
        const canvas = renderer.getCanvas();
        if (!canvas) return false;
        const obj = targetId
          ? canvas.getObjects().find(o => (o as any).__ydesignId === targetId)
          : canvas.getActiveObject();
        if (!(obj instanceof FabricImage)) return false;
        const elementId = (obj as any).__ydesignId as string | undefined;
        if (!elementId) return false;
        const el = (obj as any)._element as HTMLImageElement | undefined;
        const fullW = el?.naturalWidth || el?.width || obj.width;
        const fullH = el?.naturalHeight || el?.height || obj.height;
        const displayW = Math.round(fullW * (obj.scaleX || 1));
        const displayH = Math.round(fullH * (obj.scaleY || 1));
        const center = obj.getCenterPoint();
        ctx.transaction(tx => {
          tx.updateElement(elementId, {
            x: Math.round(center.x - displayW / 2),
            y: Math.round(center.y - displayH / 2),
            width: displayW,
            height: displayH,
            scaleX: 1,
            scaleY: 1,
            crop: undefined,
          } as any);
        });
        return true;
      };

      const cropSelectedImagesToSquare = () => {
        const canvas = renderer.getCanvas();
        if (!canvas) return false;
        const patches: Array<{ id: string; patch: Record<string, unknown> }> = [];
        for (const id of ctx.getState().session.selectionIds) {
          const obj = canvas.getObjects().find(item => (item as any).__ydesignId === id);
          const el = obj ? renderer.getElement(obj) : undefined;
          if (!(obj instanceof FabricImage) || el?.type !== 'image' || el.locked || (obj as any).__ydesignLoading) continue;
          if (Math.abs(el.width - el.height) < 0.5) continue;
          const natural = obj.getOriginalSize();
          const crop = el.crop ?? { x: 0, y: 0, width: natural.width || obj.width, height: natural.height || obj.height };
          const side = Math.min(el.width, el.height);
          const width = crop.width * (side / el.width);
          const height = crop.height * (side / el.height);
          patches.push({
            id,
            patch: {
              x: Math.round(el.x + (el.width - side) / 2),
              y: Math.round(el.y + (el.height - side) / 2),
              width: Math.round(side),
              height: Math.round(side),
              crop: {
                x: Math.round(crop.x + (crop.width - width) / 2),
                y: Math.round(crop.y + (crop.height - height) / 2),
                width: Math.round(width),
                height: Math.round(height),
              },
            },
          });
        }
        if (patches.length === 0) return false;
        ctx.transaction(tx => {
          for (const { id, patch } of patches) tx.updateElement(id, patch as any);
        });
        return true;
      };

      ctx.registerCommand('cropSelectedImagesToSquare', cropSelectedImagesToSquare);
      ctx.registerCommand('startImageCrop', startCrop);
      ctx.registerCommand('finishImageCrop', finishCrop);
      ctx.registerCommand('cancelImageCrop', cancelCrop);
      ctx.registerCommand('resetImageCrop', resetCrop);
      ctx.registerCommand('isImageCropping', () => Boolean(activeCrop));
      ctx.registerCommand('get:fabric-image-crop', () => ({
        start: startCrop,
        finish: finishCrop,
        cancel: cancelCrop,
        reset: resetCrop,
        isCropping: () => Boolean(activeCrop),
      }));
    },
    setupCanvas(canvas, ctx) {
      const onDblClick = (e: any) => {
        if (ctx.executeCommand?.('isImageCropping')) {
          ctx.executeCommand?.('finishImageCrop');
          return;
        }
        if (e.target instanceof FabricImage) {
          ctx.executeCommand?.('startImageCrop', (e.target as any).__ydesignId);
        }
      };
      const onSelectionChange = () => {
        if (ctx.executeCommand?.('isImageCropping')) {
          const active = canvas.getActiveObject();
          if (!(active instanceof FabricImage) || !(active as any).__ydesignCropping) {
            ctx.executeCommand?.('finishImageCrop');
          }
        }
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if ((e.key === 'Enter' || e.key === 'Escape') && ctx.executeCommand?.('isImageCropping')) {
          e.preventDefault();
          ctx.executeCommand?.('finishImageCrop');
        }
      };
      canvas.on('mouse:dblclick', onDblClick);
      canvas.on('selection:cleared', onSelectionChange);
      canvas.on('selection:updated', onSelectionChange);
      if (typeof window !== 'undefined') {
        window.addEventListener('keydown', onKeyDown);
      }

      return () => {
        if (ctx.executeCommand?.('isImageCropping')) {
          ctx.executeCommand?.('finishImageCrop');
        }
        canvas.off('mouse:dblclick', onDblClick);
        canvas.off('selection:cleared', onSelectionChange);
        canvas.off('selection:updated', onSelectionChange);
        if (typeof window !== 'undefined') {
          window.removeEventListener('keydown', onKeyDown);
        }
      };
    },
  });

export const createImageStrokePlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-image-stroke', handlerKey: 'imageStrokeHandler', HandlerClass: ImageStrokeHandler, config });

export const createImageFiltersPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-image-filters', handlerKey: 'imageFiltersHandler', HandlerClass: ImageFiltersHandler, config });

export const createInpaintPlugin = (config?: Partial<EditorConfig>): EditorPlugin => {
  let activeId: string | null = null;
  const getHandler = (renderer: FabricRenderer): InpaintHandler | null => {
    const canvas = renderer.getCanvas();
    if (!canvas) return null;
    return (getOrCreateFabricHandlerRuntime(renderer, canvas, config).handlers.inpaintHandler as InpaintHandler | undefined) ?? null;
  };
  const findImage = (renderer: FabricRenderer, id: string) =>
    renderer.getCanvas()?.getObjects().find(obj => (obj as FabricObject & { __ydesignId?: string }).__ydesignId === id);

  return defineFabricPlugin({
    name: 'fabric-inpaint',
    setup(ctx, renderer) {
      ctx.registerCommand('get:fabric-inpaint', () => getHandler(renderer));
      ctx.registerCommand('startInpaint', (id?: string) => {
        const targetId = id ?? ctx.getState().session.selectionIds[0];
        if (!targetId) return false;
        const element = ctx.getState().document.pages
          .find(page => page.id === ctx.getState().session.activePageId)
          ?.children.find(el => el.id === targetId);
        if (!element || element.type !== 'image') return false;
        const image = findImage(renderer, targetId);
        const handler = getHandler(renderer);
        if (!handler || !image) return false;
        handler.activate(image as FabricImage);
        activeId = targetId;
        return true;
      });
      ctx.registerCommand('stopInpaint', () => {
        getHandler(renderer)?.deactivate();
        activeId = null;
      });
      ctx.registerCommand('setInpaintMode', (mode: 'brush' | 'rect' | 'lasso' | 'eraser') => {
        getHandler(renderer)?.setMode(mode);
      });
      ctx.registerCommand('setInpaintBrush', (size: number) => {
        getHandler(renderer)?.setBrushSize(size);
      });
      ctx.registerCommand('undoInpaint', () => {
        getHandler(renderer)?.undo();
      });
      ctx.registerCommand('redoInpaint', () => {
        getHandler(renderer)?.redo();
      });
      ctx.registerCommand('exportInpaint', async () => getHandler(renderer)?.exportMaskAndImage() ?? null);
      ctx.registerCommand('applyInpaintResult', (src: string) => {
        if (!activeId || !src) return false;
        const id = activeId;
        getHandler(renderer)?.deactivate();
        activeId = null;
        ctx.transaction(tx => tx.updateElement(id, { src }));
        return true;
      });
    },
    setupCanvas(canvas, ctx, renderer) {
      const state = ctx.getState();
      const activePage =
        state.document.pages.find(p => p.id === state.session.activePageId) ?? state.document.pages[0];
      const mergedConfig: Partial<EditorConfig> = activePage
        ? {
            ...config,
            workareaConfig: {
              width: activePage.width,
              height: activePage.height,
              background: toWorkareaBackground(activePage.background),
              ...config?.workareaConfig,
            },
          }
        : config ?? {};
      const runtime = getOrCreateFabricHandlerRuntime(renderer, canvas, mergedConfig);
      const instance = new InpaintHandler({
        canvas,
        config: runtime.config,
        editor: runtime.editorProxy as any,
        state: runtime.state,
      });
      runtime.handlers.inpaintHandler = instance;
      return () => {
        instance.deactivate();
        if (runtime.handlers.inpaintHandler === instance) delete runtime.handlers.inpaintHandler;
        activeId = null;
      };
    },
  });
};

// --- 输入、历史与导出类 Fabric 插件 ---
export const createEventPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-event', handlerKey: 'eventHandler', HandlerClass: EventHandler, config });

export const createHotkeyPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-hotkey', handlerKey: 'hotkeyHandler', HandlerClass: HotkeyHandler, config });

export const createHistoryFabricPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-history', handlerKey: 'historyHandler', HandlerClass: HistoryHandler, config });

export const createRendererExportPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-renderer-export', handlerKey: 'rendererHandler', HandlerClass: RendererHandler, config });

export const createScenePlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-scene', handlerKey: 'sceneHandler', HandlerClass: SceneHandler, config });

export interface FabricHandlerPluginsConfig {
  config?: Partial<EditorConfig>;
  workarea?: boolean;
  zoom?: boolean;
  resize?: boolean;
  ruler?: boolean;
  guidelines?: boolean;
  custom?: boolean;
  objects?: boolean;
  layer?: boolean;
  alignment?: boolean;
  lock?: boolean;
  imageCrop?: boolean;
  imageStroke?: boolean;
  imageFilters?: boolean;
  inpaint?: boolean;
  event?: boolean;
  hotkey?: boolean;
  history?: boolean;
  rendererExport?: boolean;
  scene?: boolean;
}

/**
 * 一键按需组合全部 19 个 Fabric Handler 插件（默认全部开启，也可按项设为 false 禁用）。
 */
export function createFabricHandlerPlugins(options: FabricHandlerPluginsConfig = {}): EditorPlugin[] {
  const { config } = options;
  const entries: Array<[keyof Omit<FabricHandlerPluginsConfig, 'config'>, () => EditorPlugin]> = [
    ['custom', () => createCustomPlugin(config)],
    ['workarea', () => createWorkareaPlugin(config)],
    ['zoom', () => createZoomPlugin(config)],
    ['objects', () => createObjectsPlugin(config)],
    ['event', () => createEventPlugin(config)],
    ['hotkey', () => createHotkeyPlugin(config)],
    ['lock', () => createLockPlugin(config)],
    ['layer', () => createLayerPlugin(config)],
    ['alignment', () => createAlignmentPlugin(config)],
    ['rendererExport', () => createRendererExportPlugin(config)],
    ['history', () => createHistoryFabricPlugin(config)],
    ['scene', () => createScenePlugin(config)],
    ['imageFilters', () => createImageFiltersPlugin(config)],
    ['imageCrop', () => createImageCropPlugin(config)],
    ['guidelines', () => createGuidelinesPlugin(config)],
    ['resize', () => createResizePlugin(config)],
    ['imageStroke', () => createImageStrokePlugin(config)],
    ['inpaint', () => createInpaintPlugin(config)],
    ['ruler', () => createRulerPlugin(config)],
  ];

  const list: EditorPlugin[] = [];
  for (const [key, factory] of entries) {
    if (options[key] !== false) {
      list.push(factory());
    }
  }
  return list;
}
