export interface SectionItem {
  id: string;
  label?: string;
  order?: number;
  disabled?: boolean;
  [key: string]: unknown;
}

export interface SectionOverride {
  id: string;
  /** 设为 false 表示移除该默认面板 */
  enabled?: boolean;
  order?: number;
  replace?: SectionItem;
}

/**
 * 解析侧边栏 Section 列表：支持排序、替换、移除与默认回退。
 * 当所有面板都被移除时，可按 fallbackToFirst 回退或返回空数组。
 */
export function resolveSections<T extends SectionItem>(
  defaults: readonly T[],
  overrides?: readonly SectionOverride[],
  extra?: readonly T[]
): T[] {
  const overrideMap = new Map<string, SectionOverride>();
  for (const ov of overrides ?? []) {
    overrideMap.set(ov.id, ov);
  }

  const list: Array<T & { _idx: number }> = [];
  defaults.forEach((item, idx) => {
    const ov = overrideMap.get(item.id);
    if (ov?.enabled === false) return;
    const resolved = (ov?.replace ? { ...ov.replace } : { ...item }) as T;
    const order = ov?.order ?? resolved.order ?? idx;
    list.push({ ...resolved, order, _idx: idx });
  });

  (extra ?? []).forEach((item, i) => {
    const ov = overrideMap.get(item.id);
    if (ov?.enabled === false) return;
    const order = ov?.order ?? item.order ?? defaults.length + i;
    list.push({ ...item, order, _idx: defaults.length + i });
  });

  list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a._idx - b._idx);
  return list.map(({ _idx, ...rest }) => rest as unknown as T);
}

export type SlotConfig<T> = T | false | undefined;

/**
 * 解析工具栏 Slots：支持默认、false 隐藏、自定义替换。
 */
export function resolveToolbarSlots<Slots extends Record<string, unknown>>(
  defaults: Slots,
  overrides?: { [K in keyof Slots]?: SlotConfig<Slots[K]> }
): { [K in keyof Slots]: Slots[K] | null } {
  const result = {} as { [K in keyof Slots]: Slots[K] | null };
  for (const key of Object.keys(defaults) as Array<keyof Slots>) {
    const ov = overrides?.[key];
    if (ov === false) {
      result[key] = null;
    } else if (ov !== undefined) {
      result[key] = ov as Slots[typeof key];
    } else {
      result[key] = defaults[key];
    }
  }
  return result;
}
