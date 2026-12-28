import { normalizePaint } from './paint';
import type { EditorSnapshot } from '../store/editor-store';
import type { DesignElement, LineMarker, Paint, ShadowStyle, StrokeAlign, StrokeCap, StrokeJoin } from './schema';

/** 选区样式补丁；`strokeDash` / `shadow` 传 null 表示移除 */
export interface StylePatch {
  fill?: Paint;
  stroke?: Paint;
  strokeWidth?: number;
  strokeDash?: readonly number[] | null;
  strokeCap?: StrokeCap;
  strokeJoin?: StrokeJoin;
  startMarker?: LineMarker;
  endMarker?: LineMarker;
  cornerRadius?: number;
  strokeAlign?: StrokeAlign;
  shadow?: ShadowStyle | null;
}

export type StyleKey = keyof StylePatch;

/** 各类元素支持的样式：命令据此过滤，UI 据此决定显示哪些控件；新增图形类型时只需在此登记 */
const SUPPORTED_STYLES: Record<DesignElement['type'], readonly StyleKey[]> = {
  rect: ['fill', 'stroke', 'strokeWidth', 'strokeDash', 'strokeCap', 'strokeJoin', 'strokeAlign', 'cornerRadius', 'shadow'],
  shape: ['fill', 'stroke', 'strokeWidth', 'strokeDash', 'strokeCap', 'strokeJoin', 'strokeAlign', 'shadow'],
  line: ['stroke', 'strokeWidth', 'strokeDash', 'strokeCap', 'startMarker', 'endMarker', 'shadow'],
  image: ['stroke', 'strokeWidth', 'strokeDash', 'shadow'],
  text: ['fill', 'stroke', 'strokeWidth', 'shadow'],
  group: ['shadow'],
  unknown: [],
};

export function getSupportedStyles(el: Pick<DesignElement, 'type'>): readonly StyleKey[] {
  return SUPPORTED_STYLES[el.type] ?? [];
}

/**
 * 计算元素自身及组内后代的补丁，合并为顶层元素的一个补丁；锁定的元素（含组内）不修改，没有变化时返回 null。
 * `nested` 表示该元素位于选中的组内。
 */
export function resolveUnlockedPatch(
  el: DesignElement,
  resolve: (el: DesignElement, nested: boolean) => Partial<DesignElement> | null,
  nested = false
): Partial<DesignElement> | null {
  if (el.locked) return null;
  const own = resolve(el, nested);
  if (el.type !== 'group') return own;
  let changed = false;
  const children = el.children.map(child => {
    const patch = resolveUnlockedPatch(child, resolve, true);
    if (!patch) return child;
    changed = true;
    return { ...child, ...patch } as DesignElement;
  });
  return changed ? ({ ...own, children } as Partial<DesignElement>) : own;
}

/** 按图层顺序计算选区内各顶层元素的补丁，跳过锁定和没有变化的元素 */
export function resolveSelectionPatches(
  { document, session }: EditorSnapshot,
  resolve: (el: DesignElement, nested: boolean) => Partial<DesignElement> | null
): Array<{ id: string; patch: Partial<DesignElement> }> {
  const ids = new Set(session.selectionIds);
  const page = document.pages.find(p => p.id === session.activePageId);
  return (page?.children ?? []).flatMap(el => {
    const patch = ids.has(el.id) ? resolveUnlockedPatch(el, resolve) : null;
    return patch ? [{ id: el.id, patch }] : [];
  });
}

const nonNegative = (value: number) => Math.max(0, Number.isFinite(value) ? value : 0);

/** 样式补丁 → 该元素的字段补丁；没有实际变化时返回 null */
export function resolveStylePatch(el: DesignElement, patch: StylePatch): Partial<DesignElement> | null {
  const supported = getSupportedStyles(el);
  const has = (key: StyleKey) => patch[key] !== undefined && supported.includes(key);
  const current = el as unknown as Record<string, unknown>;
  const next: Record<string, unknown> = {};

  if (has('fill')) next.fill = normalizePaint(patch.fill, '#cccccc');
  if (has('stroke')) {
    const stroke = normalizePaint(patch.stroke, '#000000');
    // 直线和图片只支持纯色描边，多选时设置渐变取其首个颜色
    next.stroke = (el.type === 'line' || el.type === 'image') && typeof stroke !== 'string' ? (stroke.stops[0]?.color ?? '#000000') : stroke;
  }
  if (has('strokeWidth')) {
    next.strokeWidth = nonNegative(patch.strokeWidth!);
    // 首次加描边时给默认颜色，否则设置了宽度也看不到
    if (next.strokeWidth && !next.stroke && !current.stroke) next.stroke = '#000000';
  }
  if (has('strokeDash')) next.strokeDash = patch.strokeDash?.length ? [...patch.strokeDash] : undefined;
  for (const key of ['strokeCap', 'strokeJoin', 'startMarker', 'endMarker'] as const) if (has(key)) next[key] = patch[key];
  if (has('strokeAlign') && (patch.strokeAlign === 'inside' || patch.strokeAlign === 'center' || patch.strokeAlign === 'outside')) {
    next.strokeAlign = patch.strokeAlign;
  }
  if (has('cornerRadius')) next.rx = next.ry = nonNegative(patch.cornerRadius!);
  if (has('shadow')) next.shadow = patch.shadow ? { ...patch.shadow, blur: nonNegative(patch.shadow.blur) } : undefined;

  const changed = Object.keys(next).some(key => JSON.stringify(next[key]) !== JSON.stringify(current[key]));
  return changed ? (next as Partial<DesignElement>) : null;
}
