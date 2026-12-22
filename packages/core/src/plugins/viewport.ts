import { definePlugin, type EditorPlugin } from '../plugin/types';

export interface ViewportPluginOptions {
  minZoom?: number;
  maxZoom?: number;
  /** 每次放大/缩小的倍率 */
  zoomStep?: number;
  /** 适合屏幕时页面占可视区域的比例 */
  fitRatio?: number;
}

/**
 * 视口缩放插件（与渲染器无关）。
 * 当前比例统一从 `state.session.viewport.zoom` 读取；渲染器未挂载或不提供可视尺寸时只更新比例。
 */
export function createViewportPlugin(options: ViewportPluginOptions = {}): EditorPlugin {
  const { minZoom = 0.05, maxZoom = 20, zoomStep = 1.2, fitRatio = 0.6 } = options;
  const clamp = (zoom: number) => Math.max(minZoom, Math.min(maxZoom, zoom));

  return definePlugin({
    name: 'viewport',
    setup(ctx) {
      const getSize = () => ctx.getRenderer()?.getViewportSize?.() ?? null;

      /** 以可视区域中心为锚点缩放 */
      const setZoom = (value: number) => {
        if (!Number.isFinite(value)) return;
        const vp = ctx.getState().session.viewport;
        const zoom = clamp(value);
        const size = getSize();
        if (!size) {
          ctx.setViewport({ ...vp, zoom });
          return;
        }
        const ratio = zoom / vp.zoom;
        const cx = size.width / 2;
        const cy = size.height / 2;
        ctx.setViewport({ zoom, x: cx - (cx - vp.x) * ratio, y: cy - (cy - vp.y) * ratio });
      };

      /** 页面居中显示；不传 zoom 时自动适合屏幕 */
      const centerPage = (value?: number) => {
        const { document, session } = ctx.getState();
        const page = document.pages.find(p => p.id === session.activePageId);
        const size = getSize();
        if (!page || !size) return;
        const zoom = clamp(value ?? Math.min(size.width / page.width, size.height / page.height) * fitRatio);
        ctx.setViewport({
          zoom,
          x: (size.width - page.width * zoom) / 2,
          y: (size.height - page.height * zoom) / 2,
        });
      };

      ctx.registerCommand('setZoom', setZoom);
      ctx.registerCommand('zoomIn', () => setZoom(ctx.getState().session.viewport.zoom * zoomStep));
      ctx.registerCommand('zoomOut', () => setZoom(ctx.getState().session.viewport.zoom / zoomStep));
      ctx.registerCommand('zoomToFit', () => centerPage());
      ctx.registerCommand('zoomToActualSize', () => centerPage(1));
    },
  });
}
