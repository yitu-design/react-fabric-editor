/**
 * YDesign v2 无引擎依赖的文档数据模型。
 * 字段类型与 `SCHEMA_VERSION` 以 `@ydesign/schema` 为准；这里保留运行时辅助函数。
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

import {
  SCHEMA_VERSION,
  type EditorDocument,
  type LineElement,
  type Paint,
  type RectElement,
  type ShapeElement,
  type StrokeAlign,
  type TextElement,
} from '@ydesign/schema';

export { SCHEMA_VERSION };
export type {
  JsonPrimitive,
  JsonValue,
  GradientStop,
  GradientPaint,
  Paint,
  ShadowStyle,
  BaseElement,
  StrokeCap,
  StrokeJoin,
  StrokeAlign,
  RectElement,
  ShapeGeometry,
  ShapeElement,
  LineMarker,
  LineElement,
  TextCharStyle,
  TextStyleRange,
  TextElement,
  ImageCrop,
  ImageFilter,
  ImageElement,
  GroupElement,
  UnknownElement,
  DesignElement,
  FontResource,
  DesignPage,
  DesignDocument,
  EditorDocument,
} from '@ydesign/schema';

export const GEOMETRY_EPSILON = 1e-4;

export class UnsupportedSchemaVersionError extends Error {
  public readonly version: string;
  constructor(version: string) {
    super(`Unsupported document schemaVersion: ${version}`);
    this.name = 'UnsupportedSchemaVersionError';
    this.version = version;
  }
}

/** 解析元素实际使用的描边位置。图片不提供位置设置：有蒙版为 center，否则为原生居中描边 */
export function resolveStrokeAlign(el: {
  type: string;
  strokeAlign?: StrokeAlign;
  mask?: unknown;
}): StrokeAlign {
  if (el.type === 'image') return 'center';
  if (el.strokeAlign === 'inside' || el.strokeAlign === 'center' || el.strokeAlign === 'outside') return el.strokeAlign;
  return 'center';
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
