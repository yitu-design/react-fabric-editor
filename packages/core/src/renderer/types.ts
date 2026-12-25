import type { ExportBudget, ExportPhysicalSize, ExportStrategy } from '../models/export';
import type { DesignElement, DesignPage, FontResource, TextElement, TextStyleRange } from '../models/schema';
import type { TextEditingState } from '../models/text';

export interface Viewport {
  zoom: number;
  x: number;
  y: number;
}

export type DocumentChange =
  | { type: 'page:replace'; pageId: string; page: DesignPage }
  | { type: 'element:add'; pageId: string; element: DesignElement; index?: number }
  | { type: 'element:update'; pageId: string; id: string; patch: Partial<DesignElement> }
  | { type: 'element:remove'; pageId: string; id: string }
  /** 文档级变更，不下发给渲染器的 applyChanges */
  | { type: 'document:settings'; unit?: string; dpi?: number }
  | { type: 'fonts:replace'; fonts: readonly FontResource[] };

export interface ChangeSet {
  revision: number;
  /** layout：字体加载等原因使文字尺寸变化，由渲染器触发，不进入历史 */
  source: 'command' | 'history' | 'load' | 'layout';
  changes: readonly DocumentChange[];
}

export interface TransformUpdate {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  flipX?: boolean;
  flipY?: boolean;
  skewX?: number;
  skewY?: number;
  /** 文字等比缩放时，字号随之变化 */
  fontSize?: number;
  styles?: TextStyleRange[];
}

export interface WheelInput {
  deltaX: number;
  deltaY: number;
  /** 按住 ⌘ / Ctrl（触控板双指捏合同样如此） */
  zoom: boolean;
  /** 已处理时调用，阻止浏览器滚动或缩放页面 */
  preventDefault(): void;
}

export type RendererInput =
  | { type: 'selection:change'; ids: readonly string[] }
  | { type: 'transform:start'; ids: readonly string[] }
  | {
      type: 'transform:preview';
      updates: readonly TransformUpdate[];
    }
  | {
      type: 'transform:commit';
      updates: readonly TransformUpdate[];
    }
  | { type: 'transform:cancel' }
  | {
      type: 'text:commit';
      id: string;
      text: string;
      styles?: TextStyleRange[];
      width: number;
      height: number;
      x: number;
      y: number;
      /** 编辑已结束；此时内容为空的文字会被删除 */
      finished?: boolean;
    }
  | { type: 'text:editing'; editing: TextEditingState | null }
  /** 字体加载完成等原因使文字需要重新测量 */
  | { type: 'text:layout' }
  | { type: 'font:error'; fontFamily: string; cause?: unknown }
  | { type: 'viewport:change'; viewport: Viewport }
  | ({ type: 'wheel' } & WheelInput);

export interface RendererCapabilities {
  textEditing?: boolean;
  imageCrop?: boolean;
  imageFilters?: boolean;
  exportImage?: boolean;
  exportSVG?: boolean;
  overlay?: boolean;
}

export interface ExportOptions {
  /** 图片加载失败时默认中止导出；设为 true 则以灰色占位继续 */
  ignoreMissingImages?: boolean;
  /** 取消导出，Promise 以 AbortError 拒绝 */
  signal?: AbortSignal;
}

export interface ExportSvgOptions extends ExportOptions {
  /** 把用到的字体文件内嵌进 SVG，单独打开也能正常显示；设为 false 则只写字体地址，文件更小。缺省 true */
  embedFonts?: boolean;
}

export interface ExportImageOptions extends ExportOptions, ExportBudget {
  format?: 'png' | 'jpeg' | 'webp';
  quality?: number;
  multiplier?: number;
  /**
   * auto（缺省）：预算（`maxSide` / `maxArea`）内一次绘制，超出时 PNG 自动分条导出；
   * tiled：始终分条，仅支持 PNG。
   */
  strategy?: ExportStrategy | 'auto';
  /** 导出进度，0～1 */
  onProgress?: (ratio: number) => void;
  /** 目标物理尺寸与 DPI，优先于 `multiplier`；与页面比例不同时在该范围内等比缩放。DPI 会写入 PNG / JPEG 文件 */
  size?: ExportPhysicalSize;
  /** 使用 `multiplier` 时写入文件的 DPI；缺省不写入，清晰度检查按 72 计算 */
  dpi?: number;
}

export interface ExportFeasibility {
  feasible: boolean;
  exportWidth: number;
  exportHeight: number;
  reason?: 'EXCEEDS_MAX_SIDE' | 'EXCEEDS_MAX_AREA';
  threshold: { maxSide: number; maxArea: number };
}

export const DEFAULT_EXPORT_MAX_SIDE = 8000;

/** 检测「页面尺寸 × multiplier」是否超过客户端建议阈值（纯函数，与渲染器无关） */
export function checkExportFeasibility(
  width: number,
  height: number,
  multiplier = 1,
  options?: { maxSide?: number; maxArea?: number }
): ExportFeasibility {
  const maxSide = options?.maxSide ?? DEFAULT_EXPORT_MAX_SIDE;
  const maxArea = options?.maxArea ?? maxSide * maxSide;
  const exportWidth = Math.round(width * multiplier);
  const exportHeight = Math.round(height * multiplier);
  const threshold = { maxSide, maxArea };
  if (exportWidth > maxSide || exportHeight > maxSide) {
    return { feasible: false, exportWidth, exportHeight, reason: 'EXCEEDS_MAX_SIDE', threshold };
  }
  if (exportWidth * exportHeight > maxArea) {
    return { feasible: false, exportWidth, exportHeight, reason: 'EXCEEDS_MAX_AREA', threshold };
  }
  return { feasible: true, exportWidth, exportHeight, threshold };
}

export interface Renderer {
  readonly name: string;
  readonly capabilities?: RendererCapabilities;
  mount(container: HTMLElement): void | Promise<void>;
  /** 释放当前容器及交互资源，保留插件注册和重新挂载能力。 */
  unmount?(): void;
  render(page: DesignPage): void;
  applyChanges(changeSet: ChangeSet): void;
  setSelection(ids: readonly string[]): void;
  setViewport(viewport: Viewport): void;
  resize(width: number, height: number): void;
  /** 可视区域的 CSS 像素尺寸，用于居中缩放与适合屏幕；未挂载时返回 null */
  getViewportSize?(): { width: number; height: number } | null;
  /** 将指定页面导出为位图 Blob（不含选区框与棋盘格底纹） */
  exportImage?(page: DesignPage, options?: ExportImageOptions): Promise<Blob>;
  /** 将指定页面导出为 SVG 字符串 */
  exportSVG?(page: DesignPage, options?: ExportSvgOptions): Promise<string>;
  /** 读取已缓存图片的自然像素尺寸，供 `inspectExport` 评估清晰度 */
  getImageNaturalSize?(src: string): { width: number; height: number } | null;
  /** 按渲染器的排版结果测量文字尺寸；未挂载或无法测量时返回 null */
  measureText?(el: TextElement): { width: number; height: number } | null;
  /** 注册字体地址，文字用到时才下载；同名字体以最后注册的为准 */
  registerFonts?(fonts: readonly FontResource[]): void;
  /** 立即加载指定字体，失败时 reject */
  loadFont?(fontFamily: string): Promise<void>;
  /** 进入文字编辑；元素不存在或不可编辑时返回 false */
  startTextEditing?(id: string): boolean;
  stopTextEditing?(): void;
  onInput(listener: (input: RendererInput) => void): () => void;
  destroy(): void | Promise<void>;
}
