/**
 * YDesign v2 无引擎依赖的文档数据模型（Schema）。
 * 这是 v1.0.0 的存储格式，字段清单见 docs/architecture/document-schema.md。
 *
 * 几何约定（跨渲染器统一规范）：
 * - 坐标原点：页面左上角 (0, 0)，x 向右，y 向下。
 * - 旋转角度：顺时针度数，规范化到 [0, 360)，旋转中心为元素自身包围盒中心。
 * - 斜切：`skewX` / `skewY` 为度数，缺省 0；变换顺序与 Fabric 一致（先 skewY，再 skewX，再缩放与翻转）。
 * - 父子坐标：Group 子元素坐标相对于 Group 原点。
 * - 浮点容差：1e-4（用于跨引擎几何断言与去重）。
 *
 * 兼容：读取时忽略未知字段。只新增可选字段时升次版本；改已有字段含义时升主版本。
 */

export const SCHEMA_VERSION = '2.1.0' as const;
export const GEOMETRY_EPSILON = 1e-4;

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export interface GradientStop {
  offset: number;
  color: string;
}

export interface GradientPaint {
  type: 'linear' | 'radial';
  /** 线性渐变方向角（度，0 = 左→右，90 = 上→下，顺时针）；径向渐变忽略 */
  angle?: number;
  stops: GradientStop[];
}

export type Paint = string | GradientPaint;

export interface ShadowStyle {
  color: string;
  blur: number;
  offsetX: number;
  offsetY: number;
}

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
  /** 水平斜切角度（度），缺省 0；为 0 时可省略 */
  skewX?: number;
  /** 垂直斜切角度（度），缺省 0；为 0 时可省略。画布回写时会折算为等价的 skewX */
  skewY?: number;
  /** 投影，数值为页面像素，不随元素缩放、旋转或翻转变化 */
  shadow?: ShadowStyle;
  custom?: Record<string, unknown>;
}

export type StrokeCap = 'butt' | 'round' | 'square';
export type StrokeJoin = 'miter' | 'round' | 'bevel';
/** 封闭轮廓描边的位置：内部、居中、外部 */
export type StrokeAlign = 'inside' | 'center' | 'outside';

export interface RectElement extends BaseElement {
  type: 'rect';
  fill: Paint;
  stroke?: Paint;
  strokeWidth?: number;
  /** 虚线的实线段与间隔，单位为描边宽度的倍数（粗细变化时比例不变）；缺省为实线 */
  strokeDash?: number[];
  /** 虚线段端点形状，缺省 butt */
  strokeCap?: StrokeCap;
  /** 拐角形状，缺省 miter */
  strokeJoin?: StrokeJoin;
  /** 描边位置，缺省 center */
  strokeAlign?: StrokeAlign;
  rx?: number;
  ry?: number;
}

/** 参数化或自由路径封闭图形的几何定义 */
export type ShapeGeometry =
  | { kind: 'ellipse' }
  | { kind: 'polygon'; sides: number }
  | { kind: 'star'; points: number; innerRatio: number }
  | { kind: 'path'; d: string; viewBox: [number, number] };

export interface ShapeElement extends BaseElement {
  type: 'shape';
  geometry: ShapeGeometry;
  fill: Paint;
  stroke?: Paint;
  strokeWidth?: number;
  /** 虚线的实线段与间隔，单位为描边宽度的倍数（粗细变化时比例不变）；缺省为实线 */
  strokeDash?: number[];
  strokeCap?: StrokeCap;
  strokeJoin?: StrokeJoin;
  /** 描边位置，缺省 center */
  strokeAlign?: StrokeAlign;
}

/** 直线端点样式：arrow 为开放箭头，triangle 为实心箭头 */
export type LineMarker = 'none' | 'arrow' | 'triangle' | 'circle';

/**
 * 直线与箭头。`width` 为长度，`height` 恒为 0，方向由 `rotation` 表示；
 * 两端点坐标用 `getLineEndpoints` 推算。
 */
export interface LineElement extends BaseElement {
  type: 'line';
  /** 仅支持纯色 */
  stroke: string;
  strokeWidth: number;
  /** 单位为描边宽度的倍数；缺省为实线 */
  strokeDash?: number[];
  strokeCap?: StrokeCap;
  startMarker?: LineMarker;
  endMarker?: LineMarker;
}

/** 部分文字的样式，只记录与整体不同的属性；其他引擎的附加属性会原样保留 */
export interface TextCharStyle {
  fill?: Paint;
  stroke?: Paint;
  strokeWidth?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold' | number;
  fontStyle?: 'normal' | 'italic';
  underline?: boolean;
  linethrough?: boolean;
}

/** 从第 `start` 个字到第 `end` 个字之前；换行符算一个字，自动换行不影响位置 */
export interface TextStyleRange {
  start: number;
  end: number;
  style: TextCharStyle;
}

/**
 * 文字框。`width` 决定自动换行；`height` 由排版结果决定，挂载渲染器后会自动更新，不需要手动设置。
 */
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
  /** 字间距，单位为字号的千分之一 */
  charSpacing?: number;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  /** 行高倍数，缺省 1.2 */
  lineHeight?: number;
  /** 是否自动换行（可在任意字符处断行）；关闭时只在手动换行处断行，文字框至少与最长的一行同宽。缺省 false */
  splitByGrapheme?: boolean;
  stroke?: Paint;
  strokeWidth?: number;
  /** 局部样式，按位置升序且互不重叠 */
  styles?: TextStyleRange[];
}

export interface ImageCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 图片滤镜。`type` 必填，其余字段是该滤镜的参数。
 * 已知类型见 `KNOWN_IMAGE_FILTERS`；未知 `type` 原样保存，渲染时跳过。
 */
export interface ImageFilter {
  type: string;
  /** `Blur` 强度，缺省 0.3 */
  blur?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  vibrance?: number;
  rotation?: number;
  noise?: number;
  blocksize?: number;
  color?: string;
  distance?: number;
  mode?: string;
  [key: string]: unknown;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  /** 高清原图地址：编辑画布用 `src` 预览，导出时自动替换为 `originalSrc` */
  originalSrc?: string;
  crop?: ImageCrop;
  /** 蒙版形状：复用 `ShapeGeometry`，贴合图片包围盒裁剪；调整图片在蒙版内的构图请配合 `crop`。描边沿蒙版轮廓绘制 */
  mask?: ShapeGeometry;
  filters?: ReadonlyArray<ImageFilter>;
  stroke?: Paint;
  strokeWidth?: number;
  /** 虚线的实线段与间隔，单位为描边宽度的倍数（粗细变化时比例不变）；缺省为实线 */
  strokeDash?: number[];
  /** 已写出的文件可能带此字段。图片渲染忽略它：无蒙版沿外侧描边，有蒙版沿轮廓居中描边 */
  strokeAlign?: StrokeAlign;
  /** 圆角，文档像素。与蒙版同时存在时取交集裁切 */
  rx?: number;
  ry?: number;
}

/** 解析元素实际使用的描边位置。图片不提供位置设置：有蒙版为 center，否则为 outside */
export function resolveStrokeAlign(el: {
  type: string;
  strokeAlign?: StrokeAlign;
  mask?: unknown;
  rx?: number;
  ry?: number;
}): StrokeAlign {
  if (el.type === 'image') return el.mask ? 'center' : 'outside';
  if (el.strokeAlign === 'inside' || el.strokeAlign === 'center' || el.strokeAlign === 'outside') return el.strokeAlign;
  return 'center';
}

export interface GroupElement extends BaseElement {
  type: 'group';
  children: DesignElement[];
}

/** 未知元素：保留原始字段与类型，避免在跨引擎/跨版本往返时静默丢数据 */
export interface UnknownElement extends BaseElement {
  type: 'unknown';
  originalType: string;
  raw: Record<string, unknown>;
}

export type DesignElement = RectElement | ShapeElement | LineElement | TextElement | ImageElement | GroupElement | UnknownElement;

export interface FontResource {
  fontFamily: string;
  /** 显示名称，缺省为 fontFamily */
  name?: string;
  /** 单个字体文件的地址；有多个字重或斜体时改用 `styles` */
  url?: string;
  /** `src` 为 CSS 写法，如 `url("https://…/a.woff2")` */
  styles?: Array<{ src: string; fontStyle?: string; fontWeight?: string | number }>;
  /** 字体列表中的预览图 */
  img?: string;
  [key: string]: unknown;
}

export interface DesignPage {
  id: string;
  name?: string;
  width: number;
  height: number;
  background: Paint;
  children: DesignElement[];
  custom?: Record<string, unknown>;
}

export interface EditorDocument {
  schemaVersion: string;
  pages: DesignPage[];
  fonts: FontResource[];
  unit?: string;
  dpi?: number;
  custom?: Record<string, unknown> | null;
}

export class UnsupportedSchemaVersionError extends Error {
  public readonly version: string;
  constructor(version: string) {
    super(`Unsupported document schemaVersion: ${version}`);
    this.name = 'UnsupportedSchemaVersionError';
    this.version = version;
  }
}

/** 将任意角度规范化到 [0, 360) */
export function normalizeAngle(angle: number): number {
  const mod = ((angle % 360) + 360) % 360;
  return Math.abs(mod) < GEOMETRY_EPSILON || Math.abs(mod - 360) < GEOMETRY_EPSILON ? 0 : mod;
}

export function createEmptyDocument(options?: {
  pageId?: string;
  width?: number;
  height?: number;
  background?: Paint;
}): EditorDocument {
  const width = options?.width ?? 1080;
  const height = options?.height ?? 1080;
  return {
    schemaVersion: SCHEMA_VERSION,
    pages: [
      {
        id: options?.pageId ?? 'page-1',
        name: 'Page 1',
        width,
        height,
        background: options?.background ?? '#ffffff',
        children: [],
      },
    ],
    fonts: [],
    unit: 'px',
    dpi: 72,
    custom: null,
  };
}

export function createRectElement(
  overrides: Partial<RectElement> & Pick<RectElement, 'id'>
): RectElement {
  return {
    type: 'rect',
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    fill: '#cccccc',
    ...overrides,
    rotation: normalizeAngle(overrides.rotation ?? 0),
  };
}

export function createShapeElement(
  overrides: Partial<ShapeElement> & Pick<ShapeElement, 'id' | 'geometry'>
): ShapeElement {
  return {
    type: 'shape',
    x: 0,
    y: 0,
    width: 120,
    height: 120,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    fill: '#cccccc',
    ...overrides,
    rotation: normalizeAngle(overrides.rotation ?? 0),
  };
}

export function createLineElement(overrides: Partial<LineElement> & Pick<LineElement, 'id'>): LineElement {
  return {
    type: 'line',
    x: 0,
    y: 0,
    width: 160,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    stroke: '#000000',
    strokeWidth: 4,
    ...overrides,
    height: 0,
    rotation: normalizeAngle(overrides.rotation ?? 0),
  };
}

export function createTextElement(overrides: Partial<TextElement> & Pick<TextElement, 'id'>): TextElement {
  return {
    type: 'text',
    x: 0,
    y: 0,
    width: 240,
    height: 44,
    scaleX: 1,
    scaleY: 1,
    opacity: 1,
    visible: true,
    locked: false,
    text: '双击编辑文字',
    fontFamily: 'sans-serif',
    fontSize: 32,
    fill: '#111827',
    lineHeight: 1.2,
    textAlign: 'left',
    splitByGrapheme: true,
    ...overrides,
    rotation: normalizeAngle(overrides.rotation ?? 0),
  };
}
