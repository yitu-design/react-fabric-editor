import type { z } from 'zod';
import type {
  fontResourceSchema,
  gradientPaintSchema,
  gradientStopSchema,
  imageCropSchema,
  imageFilterSchema,
  lineMarkerSchema,
  paintSchema,
  shadowStyleSchema,
  shapeGeometrySchema,
  strokeAlignSchema,
  strokeCapSchema,
  strokeJoinSchema,
  textCharStyleSchema,
  textStyleRangeSchema,
} from './schemas.js';

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type GradientStop = z.infer<typeof gradientStopSchema>;
export type GradientPaint = z.infer<typeof gradientPaintSchema>;
export type Paint = z.infer<typeof paintSchema>;
export type ShadowStyle = z.infer<typeof shadowStyleSchema>;
export type StrokeCap = z.infer<typeof strokeCapSchema>;
export type StrokeJoin = z.infer<typeof strokeJoinSchema>;
export type StrokeAlign = z.infer<typeof strokeAlignSchema>;
export type ShapeGeometry = z.infer<typeof shapeGeometrySchema>;
export type LineMarker = z.infer<typeof lineMarkerSchema>;
export type TextCharStyle = z.infer<typeof textCharStyleSchema>;
export type TextStyleRange = z.infer<typeof textStyleRangeSchema>;
export type ImageCrop = z.infer<typeof imageCropSchema>;
export type ImageFilter = z.infer<typeof imageFilterSchema>;
export type FontResource = z.infer<typeof fontResourceSchema>;

export interface BaseElement {
  id: string;
  type: string;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  flipX?: boolean;
  flipY?: boolean;
  skewX?: number;
  skewY?: number;
  shadow?: ShadowStyle;
  custom?: Record<string, unknown>;
}

export interface RectElement extends BaseElement {
  type: 'rect';
  fill: Paint;
  stroke?: Paint;
  strokeWidth?: number;
  strokeDash?: number[];
  strokeCap?: StrokeCap;
  strokeJoin?: StrokeJoin;
  strokeAlign?: StrokeAlign;
  rx?: number;
  ry?: number;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  geometry: ShapeGeometry;
  fill: Paint;
  stroke?: Paint;
  strokeWidth?: number;
  strokeDash?: number[];
  strokeCap?: StrokeCap;
  strokeJoin?: StrokeJoin;
  strokeAlign?: StrokeAlign;
}

export interface LineElement extends BaseElement {
  type: 'line';
  stroke: string;
  strokeWidth: number;
  strokeDash?: number[];
  strokeCap?: StrokeCap;
  startMarker?: LineMarker;
  endMarker?: LineMarker;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  fontFamily: string;
  fontSize: number;
  fill: Paint;
  fontWeight?: 'normal' | 'bold' | number;
  fontStyle?: 'normal' | 'italic';
  underline?: boolean;
  linethrough?: boolean;
  charSpacing?: number;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  lineHeight?: number;
  splitByGrapheme?: boolean;
  stroke?: Paint;
  strokeWidth?: number;
  styles?: TextStyleRange[];
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  originalSrc?: string;
  crop?: ImageCrop;
  mask?: ShapeGeometry;
  filters?: ReadonlyArray<ImageFilter>;
  stroke?: Paint;
  strokeWidth?: number;
  strokeDash?: number[];
  strokeAlign?: StrokeAlign;
}

export interface GroupElement extends BaseElement {
  type: 'group';
  children: DesignElement[];
}

export interface UnknownElement extends BaseElement {
  type: 'unknown';
  originalType: string;
  raw: Record<string, unknown>;
}

export type DesignElement =
  | RectElement
  | ShapeElement
  | LineElement
  | TextElement
  | ImageElement
  | GroupElement
  | UnknownElement;

export interface DesignPage {
  id: string;
  name?: string;
  width: number;
  height: number;
  background: Paint;
  children: DesignElement[];
  custom?: Record<string, unknown>;
}

export interface DesignDocument {
  schemaVersion: string;
  pages: DesignPage[];
  fonts: FontResource[];
  unit?: string;
  dpi?: number;
  custom?: Record<string, unknown> | null;
}

/** 与历史 core 类型名兼容 */
export type EditorDocument = DesignDocument;
