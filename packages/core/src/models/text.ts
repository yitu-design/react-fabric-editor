/**
 * 文字样式的纯函数（与渲染引擎无关）：局部样式的读取、修改、缩放，以及与 Fabric 局部样式格式的互转。
 *
 * 位置约定：`TextStyleRange.start / end` 按「用户看到的一个字」（字素）计数，换行符算一个，
 * 与编辑时的光标位置一致；自动换行不影响位置。
 */
import { roundGeometry } from './geometry';
import { normalizePaint } from './paint';
import type { TextCharStyle, TextElement, TextStyleRange } from './schema';

/** 正在编辑的文字与其选区；`start === end` 表示只有光标 */
export interface TextEditingState {
  elementId: string;
  start: number;
  end: number;
}

export type TextRange = Pick<TextEditingState, 'start' | 'end'>;

/** 可以只作用于部分文字的样式 */
const CHAR_KEYS = ['fill', 'stroke', 'strokeWidth', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'underline', 'linethrough'] as const;
/** 只能整体设置的样式 */
const BLOCK_KEYS = ['textAlign', 'lineHeight', 'charSpacing', 'splitByGrapheme'] as const;

export type TextCharKey = (typeof CHAR_KEYS)[number];
export type TextBlockKey = (typeof BLOCK_KEYS)[number];
export type TextStylePatch = Partial<Pick<TextElement, TextCharKey | TextBlockKey>>;
export type TextToggle = 'bold' | 'italic' | 'underline' | 'linethrough';

/** 影响排版尺寸的字段，变化后需要重新测量高度 */
export const TEXT_LAYOUT_KEYS: readonly (keyof TextElement)[] = [
  'text',
  'width',
  'height',
  'styles',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'charSpacing',
  'lineHeight',
  'splitByGrapheme',
];

const DEFAULTS: Partial<Record<TextCharKey, unknown>> = {
  fontWeight: 'normal',
  fontStyle: 'normal',
  underline: false,
  linethrough: false,
  strokeWidth: 0,
};

type CharStyles = Array<TextCharStyle | undefined>;

let segmenter: Intl.Segmenter | null | undefined;
function segment(line: string): string[] {
  if (segmenter === undefined) {
    segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  }
  return segmenter ? Array.from(segmenter.segment(line), s => s.segment) : Array.from(line);
}

/** 拆成单字，换行统一为 `\n` */
function splitGraphemes(text: string): string[] {
  return text.split(/\r?\n/).flatMap((line, i) => (i === 0 ? segment(line) : ['\n', ...segment(line)]));
}

const isEmpty = (style: object | undefined) => !style || Object.keys(style).length === 0;
const signature = (style: object) => JSON.stringify(Object.entries(style).sort(([a], [b]) => (a < b ? -1 : 1)));
const isSame = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

function expand(ranges: readonly TextStyleRange[] | undefined, length: number): CharStyles {
  const chars: CharStyles = new Array(length).fill(undefined);
  for (const { start, end, style } of ranges ?? []) {
    for (let i = Math.max(0, start); i < Math.min(length, end); i += 1) chars[i] = { ...chars[i], ...style };
  }
  return chars;
}

/** 合并相邻的相同样式；换行符本身没有样式，不会把同一段样式拆开 */
function compact(chars: CharStyles, graphemes: readonly string[]): TextStyleRange[] | undefined {
  const ranges: TextStyleRange[] = [];
  let open: { range: TextStyleRange; key: string } | null = null;
  graphemes.forEach((grapheme, i) => {
    if (grapheme === '\n') return;
    const style = chars[i];
    if (!style || isEmpty(style)) {
      open = null;
      return;
    }
    const key = signature(style);
    if (open?.key === key) {
      open.range.end = i + 1;
      return;
    }
    open = { range: { start: i, end: i + 1, style }, key };
    ranges.push(open.range);
  });
  return ranges.length > 0 ? ranges : undefined;
}

// ==================== 与 Fabric 局部样式互转 ====================

export type FabricTextStyles = Record<number, Record<number, Record<string, unknown>>>;
type ConvertStyle = (style: Record<string, unknown>) => Record<string, unknown>;
const keep: ConvertStyle = style => ({ ...style });

/** 模型局部样式 → Fabric 运行时格式 `{ 行: { 列: 样式 } }`（行按硬换行计） */
export function toFabricTextStyles(ranges: readonly TextStyleRange[] | undefined, text: string, convert: ConvertStyle = keep): FabricTextStyles {
  const result: FabricTextStyles = {};
  if (!ranges?.length) return result;
  const graphemes = splitGraphemes(text);
  const chars = expand(ranges, graphemes.length);
  let line = 0;
  let column = 0;
  graphemes.forEach((grapheme, i) => {
    if (grapheme === '\n') {
      line += 1;
      column = 0;
      return;
    }
    const style = chars[i];
    if (style) (result[line] ??= {})[column] = convert(style as Record<string, unknown>);
    column += 1;
  });
  return result;
}

/** Fabric 局部样式 → 模型格式；同时支持运行时的对象格式与 JSON 中的数组格式 */
export function fromFabricTextStyles(styles: unknown, text: string, convert: ConvertStyle = keep): TextStyleRange[] | undefined {
  if (!styles || typeof styles !== 'object') return undefined;
  const graphemes = splitGraphemes(text);
  const chars: CharStyles = new Array(graphemes.length).fill(undefined);
  const list = Array.isArray(styles) ? (styles as Array<{ start: number; end: number; style: Record<string, unknown> }>) : null;
  const map = styles as FabricTextStyles;
  let line = 0;
  let column = 0;
  // Fabric 数组格式的位置不计换行符
  let offset = 0;
  graphemes.forEach((grapheme, i) => {
    if (grapheme === '\n') {
      line += 1;
      column = 0;
      return;
    }
    const at = offset;
    const style = list ? list.find(item => item && item.start <= at && at < item.end)?.style : map[line]?.[column];
    if (style && !isEmpty(style)) chars[i] = convert(style) as TextCharStyle;
    column += 1;
    offset += 1;
  });
  return compact(chars, graphemes);
}

/** 模型局部样式 → Fabric JSON 的数组格式（旧编辑器保存的就是这种格式） */
export function toFabricStyleList(ranges: readonly TextStyleRange[] | undefined, text: string, convert: ConvertStyle = keep) {
  const graphemes = splitGraphemes(text);
  const newlinesBefore = (index: number) => graphemes.slice(0, index).filter(g => g === '\n').length;
  return (ranges ?? []).map(({ start, end, style }) => ({
    start: start - newlinesBefore(start),
    end: end - newlinesBefore(end),
    style: convert(style as Record<string, unknown>),
  }));
}

// ==================== 读取与修改 ====================

function sanitize(patch: TextStylePatch): TextStylePatch {
  const next = Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) as TextStylePatch;
  const clamp = (key: 'fontSize' | 'lineHeight' | 'strokeWidth' | 'charSpacing', min: number) => {
    if (!(key in next)) return;
    if (Number.isFinite(next[key])) next[key] = Math.max(min, next[key]!);
    else delete next[key];
  };
  clamp('fontSize', 1);
  clamp('lineHeight', 0.1);
  clamp('strokeWidth', 0);
  clamp('charSpacing', -1000);
  if (next.fill !== undefined) next.fill = normalizePaint(next.fill, '#111827');
  if (next.stroke !== undefined) next.stroke = normalizePaint(next.stroke, '#000000');
  return next;
}

const pickKeys = (source: object, keys: readonly string[]) => Object.fromEntries(Object.entries(source).filter(([key]) => keys.includes(key)));

/** 有选中文字时返回限定在文字长度内的范围；只有光标或选中了全部文字时返回 null，按整体处理 */
function clipRange(range: TextRange | null | undefined, length: number): TextRange | null {
  if (!range) return null;
  const start = Math.max(0, Math.min(range.start, range.end));
  const end = Math.min(length, Math.max(range.start, range.end));
  return start < end && !(start === 0 && end === length) ? { start, end } : null;
}

/**
 * 文字样式补丁 → 元素字段补丁；没有实际变化时返回 null。
 * 传入 `range` 时只改这部分文字；整体设置时会清除局部样式中的同名属性，使整段文字保持一致。
 */
export function applyTextStyle(el: TextElement, patch: TextStylePatch, range?: TextRange | null): Partial<TextElement> | null {
  const safe = sanitize(patch);
  const charPatch = pickKeys(safe, CHAR_KEYS);
  const base = el as unknown as Record<string, unknown>;
  const next: Record<string, unknown> = pickKeys(safe, BLOCK_KEYS);
  const graphemes = splitGraphemes(el.text);
  const chars = expand(el.styles, graphemes.length);
  const part = clipRange(range, graphemes.length);
  const keys = Object.keys(charPatch);

  // 首次加描边时给默认颜色，否则设置了宽度也看不到
  if (charPatch.strokeWidth && !charPatch.stroke && !el.stroke) charPatch.stroke = '#000000';

  if (part) {
    for (let i = part.start; i < part.end; i += 1) {
      const style = { ...chars[i], ...charPatch } as Record<string, unknown>;
      // 与整体一致的属性不必单独保存
      for (const key of Object.keys(charPatch)) {
        if (isSame(style[key], base[key] ?? DEFAULTS[key as TextCharKey])) delete style[key];
      }
      chars[i] = style as TextCharStyle;
    }
  } else {
    Object.assign(next, charPatch);
    for (const style of chars) if (style) for (const key of keys) delete style[key as TextCharKey];
  }
  if (keys.length > 0) next.styles = compact(chars, graphemes);

  const changed = Object.keys(next).some(key => !isSame(next[key], base[key]));
  return changed ? (next as Partial<TextElement>) : null;
}

export interface TextStyleSnapshot {
  /** 范围内第一个字的样式；整体属性取元素自身的值 */
  style: Required<Omit<TextStylePatch, 'stroke'>> & Pick<TextStylePatch, 'stroke'>;
  /** 范围内取值不一致的属性，供界面显示“混合”状态 */
  mixed: readonly TextCharKey[];
}

/** 读取文字（或其中一段）的当前样式，供工具栏显示 */
export function getTextStyle(el: TextElement, range?: TextRange | null): TextStyleSnapshot {
  const graphemes = splitGraphemes(el.text);
  const part = clipRange(range, graphemes.length) ?? { start: 0, end: graphemes.length };
  const chars = expand(el.styles, graphemes.length).filter((_, i) => i >= part.start && i < part.end && graphemes[i] !== '\n');
  const base = el as unknown as Record<string, unknown>;
  const style: Record<string, unknown> = {
    textAlign: el.textAlign ?? 'left',
    lineHeight: el.lineHeight ?? 1.2,
    charSpacing: el.charSpacing ?? 0,
    splitByGrapheme: el.splitByGrapheme ?? false,
  };
  const mixed: TextCharKey[] = [];
  for (const key of CHAR_KEYS) {
    const fallback = base[key] ?? DEFAULTS[key];
    const values = chars.length > 0 ? chars.map(c => c?.[key] ?? fallback) : [fallback];
    style[key] = values[0];
    if (values.some(value => !isSame(value, values[0]))) mixed.push(key);
  }
  return { style: style as TextStyleSnapshot['style'], mixed };
}

const TOGGLES: Record<TextToggle, { key: TextCharKey; on: TextStylePatch; off: TextStylePatch; isOn: (style: TextStyleSnapshot['style']) => boolean }> = {
  bold: {
    key: 'fontWeight',
    on: { fontWeight: 'bold' },
    off: { fontWeight: 'normal' },
    isOn: s => s.fontWeight === 'bold' || Number(s.fontWeight) >= 600,
  },
  italic: { key: 'fontStyle', on: { fontStyle: 'italic' }, off: { fontStyle: 'normal' }, isOn: s => s.fontStyle === 'italic' },
  underline: { key: 'underline', on: { underline: true }, off: { underline: false }, isOn: s => s.underline },
  linethrough: { key: 'linethrough', on: { linethrough: true }, off: { linethrough: false }, isOn: s => s.linethrough },
};

/** 范围内全部文字都已开启时才算开启；部分开启时再次切换会全部开启 */
export function isTextToggleOn({ style, mixed }: TextStyleSnapshot, toggle: TextToggle): boolean {
  const { key, isOn } = TOGGLES[toggle];
  return !mixed.includes(key) && isOn(style);
}

export const getTogglePatch = (toggle: TextToggle, on: boolean): TextStylePatch => (on ? TOGGLES[toggle].on : TOGGLES[toggle].off);

/**
 * 把缩放折算进文字：等比缩放时字号（含局部字号）与宽度同步放大，换行保持不变；
 * 非等比缩放无法用字号表达，保留为 scaleX / scaleY。`el` 的宽高为缩放前的尺寸。
 * 描边粗细不折算（调用方已换算为文档像素，渲染时以 strokeUniform 按文档像素绘制），
 * 与画布拖动时的预览一致；投影同理。
 */
export function foldTextScale(
  el: Pick<TextElement, 'width' | 'height' | 'fontSize' | 'styles'>,
  scaleX: number,
  scaleY: number
): Pick<TextElement, 'width' | 'height' | 'scaleX' | 'scaleY'> & Partial<Pick<TextElement, 'fontSize' | 'styles'>> {
  if (Math.abs(scaleX - scaleY) > 1e-3 * Math.max(scaleX, scaleY)) {
    return { width: roundGeometry(el.width), height: roundGeometry(el.height), scaleX, scaleY };
  }
  return {
    width: roundGeometry(el.width * scaleX),
    height: roundGeometry(el.height * scaleX),
    scaleX: 1,
    scaleY: 1,
    fontSize: roundGeometry(el.fontSize * scaleX),
    ...(el.styles
      ? {
          styles: el.styles.map(range => ({
            ...range,
            style: { ...range.style, ...(range.style.fontSize ? { fontSize: roundGeometry(range.style.fontSize * scaleX) } : {}) },
          })),
        }
      : {}),
  };
}
