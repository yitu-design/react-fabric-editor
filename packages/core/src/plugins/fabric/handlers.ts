import type { EditorConfig } from '../../common/interfaces';
import type { EditorPlugin } from '../../plugin/types';
import { defineFabricPlugin } from '../../renderer/fabric/fabric-plugin';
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
              background: typeof activePage.background === 'string' ? activePage.background : '#ffffff',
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
              background: typeof activePage.background === 'string' ? activePage.background : '#ffffff',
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

      const syncWorkareaSize = () => {
        const nextState = ctx.getState();
        const page =
          nextState.document.pages.find(p => p.id === nextState.session.activePageId) ?? nextState.document.pages[0];
        if (!page) return;
        if (page.width !== lastWidth || page.height !== lastHeight) {
          lastWidth = page.width;
          lastHeight = page.height;
          instance.workarea?.set({ width: page.width, height: page.height });
          instance.workarea?.setCoords();
          instance.auto();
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
export const createImageCropPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-image-crop', handlerKey: 'imageCropHandler', HandlerClass: ImageCropHandler, config });

export const createImageStrokePlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-image-stroke', handlerKey: 'imageStrokeHandler', HandlerClass: ImageStrokeHandler, config });

export const createImageFiltersPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-image-filters', handlerKey: 'imageFiltersHandler', HandlerClass: ImageFiltersHandler, config });

export const createInpaintPlugin = (config?: Partial<EditorConfig>) =>
  createHandlerPlugin({ name: 'fabric-inpaint', handlerKey: 'inpaintHandler', HandlerClass: InpaintHandler, config });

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
