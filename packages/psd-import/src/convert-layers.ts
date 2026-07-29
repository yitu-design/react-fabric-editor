import type { Color, Layer, LayerTextData } from 'ag-psd';

import { createId } from './id';
import type { DesignFont, FabricObjectJSON } from './types';

const FABRIC_VERSION = '6.9.1';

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

function layerBounds(layer: Layer): { left: number; top: number; width: number; height: number } {
  const left = layer.left ?? 0;
  const top = layer.top ?? 0;
  const right = layer.right ?? left;
  const bottom = layer.bottom ?? top;
  return {
    left,
    top,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top),
  };
}

export function createWorkarea(background: string, width: number, height: number): FabricObjectJSON {
  return {
    id: 'workarea',
    name: 'workarea',
    type: 'rect',
    version: FABRIC_VERSION,
    originX: 'left',
    originY: 'top',
    left: 0,
    top: 0,
    width,
    height,
    fill: background,
    selectable: false,
    evented: false,
    lockMovementX: true,
    lockMovementY: true,
    lockRotation: true,
    lockScalingX: true,
    lockScalingY: true,
    hasControls: false,
  };
}

function convertTextLayer(layer: Layer, text: LayerTextData): FabricObjectJSON {
  const bounds = layerBounds(layer);
  const style = text.style || {};
  const fontSize = style.fontSize ?? 16;
  const fontName = style.font?.name || 'Arial';

  return {
    id: createId('text'),
    name: layer.name || 'Text',
    type: 'textbox',
    version: FABRIC_VERSION,
    originX: 'left',
    originY: 'top',
    left: bounds.left,
    top: bounds.top,
    width: bounds.width,
    height: bounds.height,
    text: text.text || '',
    fontSize,
    fontFamily: fontName,
    fontWeight: style.fauxBold ? 'bold' : 'normal',
    fontStyle: style.fauxItalic ? 'italic' : 'normal',
    underline: Boolean(style.underline),
    linethrough: Boolean(style.strikethrough),
    fill: colorToCss(style.fillColor),
    textAlign: (text.paragraphStyle?.justification as string | undefined) || 'left',
    lineHeight: style.leading && fontSize ? style.leading / fontSize : 1.16,
    charSpacing: style.tracking ?? 0,
    opacity: layer.opacity ?? 1,
    visible: layer.hidden !== true,
    angle: 0,
  };
}

function convertRasterLayer(layer: Layer): FabricObjectJSON | null {
  const canvas = (layer as Layer & { canvas?: unknown }).canvas;
  if (!isCanvasLike(canvas) || canvas.width <= 0 || canvas.height <= 0) {
    return null;
  }

  const bounds = layerBounds(layer);
  const src = canvas.toDataURL('image/png');
  const scaleX = bounds.width / canvas.width;
  const scaleY = bounds.height / canvas.height;

  return {
    id: createId('image'),
    name: layer.name || 'Image',
    type: 'image',
    version: FABRIC_VERSION,
    originX: 'left',
    originY: 'top',
    left: bounds.left,
    top: bounds.top,
    width: canvas.width,
    height: canvas.height,
    scaleX: Number.isFinite(scaleX) && scaleX > 0 ? scaleX : 1,
    scaleY: Number.isFinite(scaleY) && scaleY > 0 ? scaleY : 1,
    src,
    crossOrigin: 'anonymous',
    opacity: layer.opacity ?? 1,
    visible: layer.hidden !== true,
    angle: 0,
  };
}

/**
 * Walk PSD layers (document order is bottom → top in ag-psd children).
 * Fabric objects are appended in the same order so later items paint above.
 */
export function convertLayers(
  layers: Layer[] | undefined,
  fonts: Map<string, DesignFont>
): FabricObjectJSON[] {
  if (!layers?.length) return [];

  const objects: FabricObjectJSON[] = [];

  for (const layer of layers) {
    if (layer.children?.length) {
      objects.push(...convertLayers(layer.children, fonts));
      continue;
    }

    if (layer.hidden && layer.opacity === 0) continue;

    if (layer.text) {
      const obj = convertTextLayer(layer, layer.text);
      const family = typeof obj.fontFamily === 'string' ? obj.fontFamily : undefined;
      if (family && family !== 'Arial') {
        fonts.set(family, { fontFamily: family });
      }
      objects.push(obj);
      continue;
    }

    const raster = convertRasterLayer(layer);
    if (raster) {
      objects.push(raster);
    }
  }

  return objects;
}
