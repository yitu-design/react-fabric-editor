import type { Color, Layer, LayerTextData } from 'ag-psd';
import type { DesignElement, FontResource, ImageElement, TextElement } from '@ydesign/schema';

import { createId } from './id.js';

type CanvasLike = {
  width: number;
  height: number;
  toDataURL: (type?: string) => string;
};

function isCanvasLike(value: unknown): value is CanvasLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as CanvasLike).toDataURL === 'function' &&
    typeof (value as CanvasLike).width === 'number' &&
    typeof (value as CanvasLike).height === 'number'
  );
}

function colorToCss(color: Color | undefined, fallback = '#000000'): string {
  if (!color) return fallback;
  if ('r' in color && 'g' in color && 'b' in color) {
    const a = 'a' in color ? color.a : 1;
    const r = Math.round(color.r);
    const g = Math.round(color.g);
    const b = Math.round(color.b);
    if (a >= 1) return `rgb(${r}, ${g}, ${b})`;
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  if ('fr' in color) {
    const r = Math.round(color.fr * 255);
    const g = Math.round(color.fg * 255);
    const b = Math.round(color.fb * 255);
    return `rgb(${r}, ${g}, ${b})`;
  }
  if ('k' in color && !('c' in color)) {
    const v = Math.round((1 - color.k) * 255);
    return `rgb(${v}, ${v}, ${v})`;
  }
  return fallback;
}

function layerBounds(layer: Layer): { x: number; y: number; width: number; height: number } {
  const x = layer.left ?? 0;
  const y = layer.top ?? 0;
  const right = layer.right ?? x;
  const bottom = layer.bottom ?? y;
  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  };
}

function baseGeometry(layer: Layer, bounds: { x: number; y: number; width: number; height: number }, rotation = 0) {
  return {
    name: layer.name || undefined,
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    rotation,
    scaleX: 1,
    scaleY: 1,
    opacity: layer.opacity ?? 1,
    visible: layer.hidden !== true,
    locked: false,
  };
}

/**
 * Photoshop EngineDict 里的 fontSize 是未乘变换的值。
 * `text.transform` 为 [xx, xy, yx, yy, tx, ty]，视觉字号 ≈ fontSize * hypot(yx, yy)。
 */
function textTransformMetrics(transform: number[] | undefined) {
  if (!transform || transform.length < 4) {
    return { scaleX: 1, scaleY: 1, rotation: 0 };
  }
  const [xx, xy, yx, yy] = transform;
  const scaleX = Math.hypot(xx, xy) || 1;
  const scaleY = Math.hypot(yx, yy) || 1;
  const rotation = (Math.atan2(xy, xx) * 180) / Math.PI;
  return { scaleX, scaleY, rotation };
}

function convertTextLayer(layer: Layer, text: LayerTextData): TextElement {
  const bounds = layerBounds(layer);
  const style = text.style || {};
  const { scaleY, rotation } = textTransformMetrics(text.transform);
  const rawSize = style.fontSize ?? 16;
  const fontSize = Math.max(1, rawSize * scaleY);
  const fontName = style.font?.name || 'Arial';
  const justification = text.paragraphStyle?.justification;
  const textAlign =
    justification === 'center' || justification === 'justify-center'
      ? 'center'
      : justification === 'right' || justification === 'justify-right'
        ? 'right'
        : justification === 'justify-left' || justification === 'justify-all'
          ? 'justify'
          : 'left';

  const strokeColor = style.strokeColor ? colorToCss(style.strokeColor) : undefined;
  // 描边宽度也随变换放大；缺省描边时给一个可见值，避免只带 strokeColor 却看不见。
  const strokeWidth = strokeColor ? Math.max(1, Math.round(fontSize * 0.04)) : undefined;

  return {
    id: createId('text'),
    type: 'text',
    ...baseGeometry(layer, bounds, rotation),
    name: layer.name || 'Text',
    text: text.text || '',
    fontSize,
    fontFamily: fontName,
    fontWeight: style.fauxBold ? 'bold' : 'normal',
    fontStyle: style.fauxItalic ? 'italic' : 'normal',
    underline: Boolean(style.underline),
    linethrough: Boolean(style.strikethrough),
    fill: colorToCss(style.fillColor),
    textAlign,
    lineHeight: style.leading && rawSize ? style.leading / rawSize : 1.16,
    charSpacing: style.tracking ?? 0,
    ...(strokeColor && strokeWidth ? { stroke: strokeColor, strokeWidth } : {}),
  };
}

function convertRasterLayer(layer: Layer): ImageElement | null {
  const canvas = (layer as Layer & { canvas?: unknown }).canvas;
  if (!isCanvasLike(canvas) || canvas.width <= 0 || canvas.height <= 0) {
    return null;
  }

  const bounds = layerBounds(layer);
  const src = canvas.toDataURL('image/png');
  const scaleX = bounds.width / canvas.width;
  const scaleY = bounds.height / canvas.height;
  const useScale = Number.isFinite(scaleX) && scaleX > 0 && Number.isFinite(scaleY) && scaleY > 0;
  const sameSize = Math.abs(bounds.width - canvas.width) < 1e-4 && Math.abs(bounds.height - canvas.height) < 1e-4;

  return {
    id: createId('image'),
    type: 'image',
    ...baseGeometry(layer, bounds),
    name: layer.name || 'Image',
    width: sameSize || !useScale ? bounds.width : canvas.width,
    height: sameSize || !useScale ? bounds.height : canvas.height,
    scaleX: sameSize || !useScale ? 1 : scaleX,
    scaleY: sameSize || !useScale ? 1 : scaleY,
    src,
  };
}

/**
 * Walk PSD layers (document order is bottom → top in ag-psd children).
 * Elements are appended in the same order so later items paint above.
 * Layer groups are flattened.
 *
 * 文字层若已有栅格像素（浏览器侧 ag-psd 会生成 canvas），优先按图片导入，
 * 以保留描边/叠加等在可编辑文字里还原不了的效果；否则退回可编辑文字并修正 transform 字号。
 */
export function convertLayers(layers: Layer[] | undefined, fonts: Map<string, FontResource>): DesignElement[] {
  if (!layers?.length) return [];

  const children: DesignElement[] = [];

  for (const layer of layers) {
    if (layer.children?.length) {
      children.push(...convertLayers(layer.children, fonts));
      continue;
    }

    if (layer.hidden && layer.opacity === 0) continue;

    if (layer.text) {
      const raster = convertRasterLayer(layer);
      if (raster) {
        children.push(raster);
        continue;
      }
      const element = convertTextLayer(layer, layer.text);
      fonts.set(element.fontFamily, { fontFamily: element.fontFamily });
      children.push(element);
      continue;
    }

    const raster = convertRasterLayer(layer);
    if (raster) {
      children.push(raster);
    }
  }

  return children;
}
