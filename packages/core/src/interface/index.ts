import { Editor } from '../editor';
import {
  Canvas,
  FabricObject,
  Group,
  ActiveSelection,
  FabricImage,
  Textbox,
  FabricText,
  Rect,
  IText,
  SerializedShadowOptions,
  XY,
} from 'fabric';
import type { BlurFilter } from '../handlers/ImageFiltersHandler';

// 滤镜参数定义

export interface ShadowOptions extends SerializedShadowOptions {
  enabled: boolean;
}

export interface HandlersOptions {
  canvas: FabricCanvas;
  config: EditorConfig;
  editor: Editor;
  state: EditorState;
}

export interface Dimension {
  width: number;
  height: number;
}

export interface EditorConfig {
  id: string;
  propertiesToInclude?: string[];
  background?: string;
  size: Dimension;
  workareaConfig: {
    width: number;
    height: number;
    background: string;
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

export type ILayerOptions = FabricObject | Group | ActiveSelection | Rect;

export type ILayer = FabricObject | FabricImage | Textbox | Group | FabricText | Rect | IText;

export interface ITemplate {
  version: string;
  objects: ILayer[];
  clipPath: Rect;
}

export { Canvas, FabricObject, Group, ActiveSelection, FabricImage, Textbox, FabricText, Rect, IText, BlurFilter, XY };
