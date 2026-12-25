import type { DesignElement, FontResource } from '@ydesign/core';

export type { FontResource as FONT };

/**
 * 将 fill 值转换为 ColorPicker 可识别的格式
 */
export const convertFillToPickerValue = (fill: any) => {
  if (!fill) return undefined;

  if (typeof fill === 'string') {
    return fill;
  }

  if (typeof fill === 'object' && 'stops' in fill && Array.isArray(fill.stops)) {
    return fill.stops.map((stop: { color: string; offset: number }) => ({
      color: stop.color,
      percent: stop.offset * 100,
    }));
  }

  if (typeof fill === 'object' && 'colorStops' in fill && Array.isArray(fill.colorStops)) {
    return fill.colorStops.map((stop: { color: string; offset: number }) => ({
      color: stop.color,
      percent: stop.offset * 100,
    }));
  }

  return undefined;
};

/** 生成随机颜色，如 '#FF5733' */
export const getRandomColor = () => {
  const letters = '0123456789ABCDEF';
  let color = '#';
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
};

const VECTOR_SHAPE_TYPES = new Set(['rect', 'shape', 'line']);

export function isVectorShape(obj?: Pick<DesignElement, 'type'> | null) {
  return !!obj && VECTOR_SHAPE_TYPES.has(obj.type);
}
