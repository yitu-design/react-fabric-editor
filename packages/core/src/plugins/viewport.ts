import type { DesignPage } from '../models/schema';
import { definePlugin, type EditorPlugin } from '../plugin/types';

export interface ViewportPluginOptions {
  minZoom?: number;
  maxZoom?: number;
  /** 每次放大/缩小的倍率 */
  zoomStep?: number;
  /** 适合屏幕时页面占可视区域的比例 */
  fitRatio?: number;
  /** 是否响应滚轮：⌘/Ctrl + 滚轮缩放，页面超出可视区域时滚轮平移 */
  wheel?: boolean;
}

/** 滚轮每单位 delta 的缩放倍率 */
const WHEEL_ZOOM_BASE = 0.999;

/** 单轴平移：页面边缘不越过可视区域中线；已越过时只允许往回移动 */
function panAxis(position: number, delta: number, pageSize: number, viewSize: number): number {
  const half = viewSize / 2;
  const next = position + delta;
  if (delta > 0) return Math.min(next, Math.max(position, half));
  if (delta < 0) return Math.max(next, Math.min(position, half - pageSize));
  return position;
}

/**
 * 视口缩放与平移插件（与渲染器无关）。
 * 当前比例统一从 `state.session.viewport.zoom` 读取；渲染器未挂载或不提供可视尺寸时只更新比例。
 */
export function createViewportPlugin(options: ViewportPluginOptions = {}): EditorPlugin {
  const { minZoom = 0.1, maxZoom = 3, zoomStep = 1.2, fitRatio = 0.6, wheel = true } = options;

  return definePlugin({
    name: 'viewport',
    setup(ctx) {
      const getViewport = () => ctx.getState().session.viewport;

      /** 当前页与可视区域尺寸；`contain` 为页面恰好完整显示时的比例 */
      const getLayout = () => {
        const { document, session } = ctx.getState();
        const page: DesignPage | undefined = document.pages.find(p => p.id === session.activePageId);
        const size = ctx.getRenderer()?.getViewportSize?.();
        if (!page || !size) return null;
        return { page, size, contain: Math.min(size.width / page.width, size.height / page.height) };
      };

      /** 可缩放范围；页面过大或过小时放宽到“适合屏幕”的比例 */
      const getZoomRange = () => {
        const layout = getLayout();
        const fit = layout ? layout.contain * fitRatio : null;
        return { min: Math.min(minZoom, fit ?? minZoom), max: Math.max(maxZoom, fit ?? maxZoom) };
      };

      const centerPage = (zoom: number) => {
        const layout = getLayout();
        if (!layout) return;
        const { page, size } = layout;
        ctx.setViewport({
          zoom,
          x: (size.width - page.width * zoom) / 2,
          y: (size.height - page.height * zoom) / 2,
        });
      };

      /** 页面能完整显示时保持居中，否则以可视区域中心为锚点缩放 */
      const setZoom = (value: number) => {
        if (!Number.isFinite(value)) return;
        const { min, max } = getZoomRange();
        const zoom = Math.max(min, Math.min(max, value));
        const vp = getViewport();
        const layout = getLayout();
        if (!layout) {
          ctx.setViewport({ ...vp, zoom });
          return;
        }
        if (zoom <= layout.contain) {
          centerPage(zoom);
          return;
        }
        const ratio = zoom / vp.zoom;
        const cx = layout.size.width / 2;
        const cy = layout.size.height / 2;
        ctx.setViewport({ zoom, x: cx - (cx - vp.x) * ratio, y: cy - (cy - vp.y) * ratio });
      };

      /** 仅当页面有部分超出可视区域时才能平移；返回是否可平移 */
      const panViewport = (dx: number, dy: number): boolean => {
        const layout = getLayout();
        if (!layout) return false;
        const { page, size } = layout;
        const { zoom, x, y } = getViewport();
        const width = page.width * zoom;
        const height = page.height * zoom;
        if (x >= 0 && y >= 0 && x + width <= size.width && y + height <= size.height) return false;
        ctx.setViewport({ zoom, x: panAxis(x, dx, width, size.width), y: panAxis(y, dy, height, size.height) });
        return true;
      };

      ctx.registerCommand('getZoomRange', getZoomRange);
      ctx.registerCommand('setZoom', setZoom);
      ctx.registerCommand('zoomIn', () => setZoom(getViewport().zoom * zoomStep));
      ctx.registerCommand('zoomOut', () => setZoom(getViewport().zoom / zoomStep));
      ctx.registerCommand('zoomToFit', () => {
        const layout = getLayout();
        if (layout) centerPage(layout.contain * fitRatio);
      });
      ctx.registerCommand('zoomToActualSize', () => centerPage(1));
      ctx.registerCommand('panViewport', panViewport);

      if (!wheel) return;
      return ctx.on('input:wheel', event => {
        if (event.zoom) {
          setZoom(getViewport().zoom * WHEEL_ZOOM_BASE ** event.deltaY);
          event.preventDefault();
        } else if (panViewport(-event.deltaX, -event.deltaY)) {
          event.preventDefault();
        }
      });
    },
  });
}
