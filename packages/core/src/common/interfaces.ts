import type { Editor } from '../editor';
import type { BlurFilter } from '../handlers/ImageFiltersHandler';
import {
  ActiveSelection,
  Canvas,
  FabricImage,
  FabricObject,
  FabricText,
  Group,
  IText,
  Rect,
  SerializedShadowOptions,
  Textbox,
  XY,
} from 'fabric';

export interface ShadowOptions extends SerializedShadowOptions {
  enabled: boolean;
}

export interface Dimension {
  width: number;
  height: number;
}

export interface EditorConfig {
  id: string;
  propertiesToInclude?: string[];
  background?: string | Record<string, unknown>;
  size: Dimension;
  workareaConfig: {
    width: number;
    height: number;
    background: string | Record<string, unknown>;
  };
}

export interface EditorState {
  activeObject: any;
  objects: any[];
  zoomRatio: number;
  editor: Editor | null;
  setActiveObject: (o: string[]) => void;
  setObjects: (o: any) => void;
  setZoomRatio: (o: any) => void;
  setEditor: (o: any) => void;
}

export interface FabricCanvasOption {
  wrapperEl: HTMLElement;
}

export type FabricCanvas<T extends any = Canvas> = T & FabricCanvasOption;

export interface HandlersOptions {
  canvas: FabricCanvas;
  config: EditorConfig;
  editor: Editor;
  state: EditorState;
}

export type ILayerOptions = FabricObject | Group | ActiveSelection | Rect;

export type ILayer = FabricObject | FabricImage | Textbox | Group | FabricText | Rect | IText;

export interface ITemplate {
  version: string;
  objects: ILayer[];
  clipPath: Rect;
}

export {
  ActiveSelection,
  BlurFilter,
  Canvas,
  FabricImage,
  FabricObject,
  FabricText,
  Group,
  IText,
  Rect,
  Textbox,
  XY,
};
