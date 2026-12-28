import type { EditorPlugin, PluginContext } from '../../plugin/types';
import { FabricImage, Gradient, InteractiveFabricObject, Point, util, type FabricObject } from 'fabric';
import { gradientToFabricOptions, normalizePaint } from '../../models/paint';
import type { Paint } from '../../models/schema';
// 该入口会连带导入 westures，因此它必须保留在 dependencies 中
import { createImageCroppingControls } from 'fabric/extensions';
import { DEFAULT_CONTROL_THEME } from '../../handlers/CustomHandler';
import { defineFabricPlugin } from '../../renderer/fabric/fabric-plugin';
import type { FabricRenderer } from '../../renderer/fabric/fabric-renderer';
import { createMaskPath2D, paintImageStroke } from '../../renderer/fabric/image-mask';
import CustomHandler from '../../handlers/CustomHandler';
import GuidelinesHandler from '../../handlers/GuidelinesHandler';
import InpaintHandler from '../../handlers/InpaintHandler';
import ResizeHandler from '../../handlers/ResizeHandler';
import RulerHandler from '../../handlers/RulerHandler';
import WorkareaHandler from '../../handlers/WorkareaHandler';
import { getFabricHandlerRuntime } from './runtime';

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

const getActivePage = (ctx: PluginContext) => {
  const { document, session } = ctx.getState();
  return document.pages.find(p => p.id === session.activePageId) ?? document.pages[0];
};

// --- 画布与视图类 Fabric 插件 ---
export const createWorkareaPlugin = (): EditorPlugin =>
  defineFabricPlugin({
    name: 'fabric-workarea',
    setupCanvas(canvas, ctx, renderer) {
      const activePage = getActivePage(ctx);
      const runtime = getFabricHandlerRuntime(renderer, canvas);
      const instance = new WorkareaHandler(
        { canvas, editor: runtime.host },
        { width: activePage.width, height: activePage.height, background: toWorkareaBackground(activePage.background) }
      );
      runtime.handlers.workareaHandler = instance;

      let lastWidth = activePage.width;
      let lastHeight = activePage.height;
      let lastBackground = JSON.stringify(activePage.background);

      const syncWorkareaSize = () => {
        const page = getActivePage(ctx);
        if (!page) return;
        const backgroundKey = JSON.stringify(page.background);
        const resized = page.width !== lastWidth || page.height !== lastHeight;
        if (resized || backgroundKey !== lastBackground) {
          lastWidth = page.width;
          lastHeight = page.height;
          lastBackground = backgroundKey;
          const fill = toFabricBackground(page.background);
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

export const createResizePlugin = (): EditorPlugin =>
  defineFabricPlugin({
    name: 'fabric-resize',
    dependencies: ['fabric-workarea'],
    setupCanvas(canvas, ctx, renderer) {
      const runtime = getFabricHandlerRuntime(renderer, canvas);
      const instance = new ResizeHandler({ canvas, editor: runtime.host });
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
          ctx.executeCommand('updatePage', { width, height });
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

export const createRulerPlugin = () =>
  defineFabricPlugin({
    name: 'fabric-ruler',
    setupCanvas(canvas, ctx, renderer) {
      const runtime = getFabricHandlerRuntime(renderer, canvas);
      let syncingFromCanvas = false;
      const instance = new RulerHandler(
        { canvas, editor: runtime.host },
        {
          onGuidelinesChange: guides => {
            syncingFromCanvas = true;
            try {
              ctx.setOverlay({ guides });
            } finally {
              syncingFromCanvas = false;
            }
          },
        }
      );
      runtime.handlers.rulerHandler = instance;

      const syncOverlay = (overlay = ctx.getState().session.overlay) => {
        instance.setColors(overlay?.rulerColors);
        const showRuler = overlay?.showRuler ?? false;
        if (showRuler) instance.enable();
        else instance.disable();
        if (!syncingFromCanvas) {
          instance.syncGuidelines(overlay?.guides ?? []);
        }
      };

      syncOverlay();
      const offOverlay = ctx.subscribe(s => s.session.overlay, syncOverlay);

      return () => {
        offOverlay();
        instance.disable();
        if (runtime.handlers.rulerHandler === instance) {
          delete runtime.handlers.rulerHandler;
        }
      };
    },
  });

export const createGuidelinesPlugin = (): EditorPlugin =>
  defineFabricPlugin({
    name: 'fabric-guidelines',
    setupCanvas(canvas, _ctx, renderer) {
      const { handlers, host } = getFabricHandlerRuntime(renderer, canvas);
      const instance = new GuidelinesHandler({ canvas, editor: host });
      handlers.guidelinesHandler = instance;
      return () => {
        instance.destroy();
        if (handlers.guidelinesHandler === instance) delete handlers.guidelinesHandler;
      };
    },
  });

/** 选中框、控制点和旋转手柄的样式与交互 */
export const createCustomPlugin = (): EditorPlugin =>
  defineFabricPlugin({
    name: 'fabric-custom',
    setupCanvas(canvas, _ctx, renderer) {
      const instance = new CustomHandler({ canvas, editor: getFabricHandlerRuntime(renderer, canvas).host });
      return () => instance.destroy();
    },
  });

// --- 媒资与图像处理类 Fabric 插件 ---
/**
 * 基于 Fabric.js v7 官方 `fabric/extensions`（`createImageCroppingControls`）的原地图片裁剪插件：
 * - 不使用带内置 mousedblclick 冲突的演示函数 enterCropMode，直接管理 controls / ghost / pan 生命周期
 * - 全程原地操作同一个 FabricImage，零克隆、零删图、零重建
 * - 支持按钮、双击图片、点击空白、按 Enter/Escape 进入/退出裁剪，并实时向 UI 派发 `crop:changed`
 * - 退出裁剪时将最新裁剪窗与显示尺寸写回 Headless Core 文档（支持 ⌘Z 撤销/重做），并保持原对象选中
 */
export const createImageCropPlugin = (): EditorPlugin =>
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
          const runtime = getFabricHandlerRuntime(renderer, canvas);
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

        const runtime = getFabricHandlerRuntime(renderer, canvas);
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
        ctx.setOverlay({ croppingElementId: elementId, drawing: null });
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
    },
    setupCanvas(canvas, ctx) {
      const onDblClick = (e: any) => {
        if (ctx.executeCommand('isImageCropping')) {
          ctx.executeCommand('finishImageCrop');
          return;
        }
        if (e.target instanceof FabricImage) {
          ctx.executeCommand('startImageCrop', (e.target as any).__ydesignId);
        }
      };
      const onSelectionChange = () => {
        if (ctx.executeCommand('isImageCropping')) {
          const active = canvas.getActiveObject();
          if (!(active instanceof FabricImage) || !(active as any).__ydesignCropping) {
            ctx.executeCommand('finishImageCrop');
          }
        }
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if ((e.key === 'Enter' || e.key === 'Escape') && ctx.executeCommand('isImageCropping')) {
          e.preventDefault();
          ctx.executeCommand('finishImageCrop');
        }
      };
      canvas.on('mouse:dblclick', onDblClick);
      canvas.on('selection:cleared', onSelectionChange);
      canvas.on('selection:updated', onSelectionChange);
      if (typeof window !== 'undefined') {
        window.addEventListener('keydown', onKeyDown);
      }

      return () => {
        if (ctx.executeCommand('isImageCropping')) {
          ctx.executeCommand('finishImageCrop');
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

export const createInpaintPlugin = (): EditorPlugin => {
  let activeId: string | null = null;
  const getHandler = (renderer: FabricRenderer): InpaintHandler | null => {
    const canvas = renderer.getCanvas();
    if (!canvas) return null;
    return getFabricHandlerRuntime(renderer, canvas).handlers.inpaintHandler ?? null;
  };
  const findImage = (renderer: FabricRenderer, id: string) =>
    renderer.getCanvas()?.getObjects().find(obj => (obj as FabricObject & { __ydesignId?: string }).__ydesignId === id);

  return defineFabricPlugin({
    name: 'fabric-inpaint',
    setup(ctx, renderer) {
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
    setupCanvas(canvas, _ctx, renderer) {
      const runtime = getFabricHandlerRuntime(renderer, canvas);
      const instance = new InpaintHandler({ canvas, editor: runtime.host });
      runtime.handlers.inpaintHandler = instance;
      return () => {
        instance.deactivate();
        if (runtime.handlers.inpaintHandler === instance) delete runtime.handlers.inpaintHandler;
        activeId = null;
      };
    },
  });
};
