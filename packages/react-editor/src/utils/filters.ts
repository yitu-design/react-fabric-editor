import type { ImageFilter } from '@ydesign/core/headless';

export const IMAGE_FILTERS = [
  { type: 'Blur', key: 'blur', label: 'blur', initial: 0.5, min: 0, max: 1, step: 0.1 },
  { type: 'Brightness', key: 'brightness', label: 'brightness', initial: 0.05, min: -1, max: 1, step: 0.01 },
  { type: 'Contrast', key: 'contrast', label: 'contrast', initial: 0.25, min: -1, max: 1, step: 0.01 },
  { type: 'Saturation', key: 'saturation', label: 'saturation', initial: 1, min: -1, max: 1, step: 0.01 },
  { type: 'Vibrance', key: 'vibrance', label: 'vibrance', initial: 1, min: -1, max: 1, step: 0.01 },
  { type: 'HueRotation', key: 'rotation', label: 'hueRotation', initial: -0.5, min: -1, max: 1, step: 0.01 },
  { type: 'Noise', key: 'noise', label: 'noise', initial: 30, min: 0, max: 1000, step: 1 },
  { type: 'Pixelate', key: 'blocksize', label: 'pixelate', initial: 10, min: 1, max: 100, step: 1 },
] as const;

export type ImageFilterControl = (typeof IMAGE_FILTERS)[number];

/** 原位替换单个滤镜的参数，保留其它滤镜的顺序、未知类型和扩展字段。null 表示关闭。 */
export function updateImageFilters(
  filters: readonly ImageFilter[] = [],
  { type, key }: ImageFilterControl,
  value: number | null
): readonly ImageFilter[] {
  const index = filters.findIndex(item => item.type === type);
  if (value === null) return index < 0 ? filters : filters.filter(item => item.type !== type);
  if (index < 0) return [...filters, { type, [key]: value }];
  if (filters[index][key] === value) return filters;
  const next = filters.slice();
  next[index] = { ...next[index], [key]: value };
  return next;
}
