import { FabricObject } from '@ydesign/core';
import type { FONT } from '@/utils/fonts';

/**
 * 将 fill 值转换为 ColorPicker 可识别的格式
 */
export const convertFillToPickerValue = (fill: any) => {
  if (!fill) return undefined;

  // 纯色字符串
  if (typeof fill === 'string') {
    return fill;
  }

  // fabric Gradient 对象 -> ColorPicker 渐变数组格式
  if (typeof fill === 'object' && 'colorStops' in fill && Array.isArray(fill.colorStops)) {
    return fill.colorStops.map((stop: { color: string; offset: number }) => ({
      color: stop.color,
      percent: stop.offset * 100,
    }));
  }

  return undefined;
};

/**
 * TODO：临时方法添加元素
 * 生成随机颜色
 * @returns 十六进制颜色值，如 '#FF5733'
 */
export const getRandomColor = () => {
  const letters = '0123456789ABCDEF';
  let color = '#';
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color;
};

/**
 * 抽取出当前使用的字体
 * @param objects - fabric 对象数组
 * @returns 字体列表
 */
export const getJSONFontFamily = (objects: any[]): FONT[] => {
  const fontsList: FONT[] = [];
  if (!objects) return [];

  for (const item of objects) {
    if (item.type.toLowerCase() === 'group') {
      const fontAry = getJSONFontFamily(item.objects);
      fontsList.push(...fontAry);
    }

    if (item.type.toLowerCase() === 'textbox') {
      if (!fontsList.some(font => font.fontFamily === item.fontFamily)) {
        fontsList.push({
          fontFamily: item.fontFamily,
        });
      }
    }
  }

  return fontsList;
};

// 判断是不是矢量图形
const VECTOR_SHAPE_TYPES = new Set(['ellipse', 'triangle', 'rect', 'line', 'circle', 'polygon', 'polyline', 'path']);

export function isVectorShape(obj?: FabricObject) {
  return !!obj && VECTOR_SHAPE_TYPES.has(obj.type);
}
