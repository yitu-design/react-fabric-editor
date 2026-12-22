import type { DesignElement, DesignPage } from '../models/schema';

export interface Viewport {
  zoom: number;
  x: number;
  y: number;
}

export type DocumentChange =
  | { type: 'page:replace'; pageId: string; page: DesignPage }
  | { type: 'element:add'; pageId: string; element: DesignElement; index?: number }
  | { type: 'element:update'; pageId: string; id: string; patch: Partial<DesignElement> }
  | { type: 'element:remove'; pageId: string; id: string };

export interface ChangeSet {
  revision: number;
  source: 'command' | 'history' | 'load';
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

export interface Renderer {
  readonly name: string;
  readonly capabilities?: RendererCapabilities;

  mount(container: HTMLElement): void | Promise<void>;
  render(page: DesignPage): void;
  applyChanges(changeSet: ChangeSet): void;
  setSelection(ids: readonly string[]): void;
  setViewport(viewport: Viewport): void;
  resize(width: number, height: number): void;
  /** 可视区域的 CSS 像素尺寸，用于居中缩放与适合屏幕；未挂载时返回 null */
  getViewportSize?(): { width: number; height: number } | null;
  onInput(listener: (input: RendererInput) => void): () => void;
  destroy(): void | Promise<void>;
}
