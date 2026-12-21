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

export type RendererInput =
  | { type: 'selection:change'; ids: readonly string[] }
  | { type: 'transform:start'; ids: readonly string[] }
  | {
      type: 'transform:preview';
      updates: ReadonlyArray<{ id: string; x?: number; y?: number; width?: number; height?: number; rotation?: number }>;
    }
  | {
      type: 'transform:commit';
      updates: ReadonlyArray<{ id: string; x?: number; y?: number; width?: number; height?: number; rotation?: number }>;
    }
  | { type: 'transform:cancel' }
  | { type: 'viewport:change'; viewport: Viewport };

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
  onInput(listener: (input: RendererInput) => void): () => void;
  destroy(): void | Promise<void>;
}
