import { filters } from 'fabric';
import type { ImageFilter } from '../../models/schema';

/** 渲染器会实例化的滤镜。参数名与 Fabric 滤镜构造参数一致，未知 type 原样保留但不绘制 */
export const KNOWN_IMAGE_FILTERS = [
  'Grayscale',
  'BlackWhite',
  'Sepia',
  'Brownie',
  'Vintage',
  'Kodachrome',
  'Technicolor',
  'Polaroid',
  'Invert',
  'Brightness',
  'Contrast',
  'Saturation',
  'Vibrance',
  'HueRotation',
  'Noise',
  'Pixelate',
  'Blur',
  'RemoveColor',
] as const;

export type KnownImageFilterType = (typeof KNOWN_IMAGE_FILTERS)[number];

/** 把文档里的滤镜说明转成 Fabric 滤镜实例。未知类型跳过，不抛错 */
export function createFabricFilters(specs?: readonly ImageFilter[]): InstanceType<(typeof filters)[keyof typeof filters]>[] {
  if (!specs?.length) return [];
  const catalog = filters as unknown as Record<string, new (options?: Record<string, unknown>) => InstanceType<(typeof filters)[keyof typeof filters]>>;
  const built = [];
  for (const spec of specs) {
    const type = spec.type === 'technicolor' ? 'Technicolor' : spec.type;
    const Filter = catalog[type];
    if (!Filter) continue;
    const { type: _type, ...options } = spec;
    if (type === 'Blur' && options.blur === undefined) options.blur = 0.3;
    built.push(new Filter(options));
  }
  return built;
}
