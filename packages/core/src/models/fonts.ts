import type { DesignElement, EditorDocument, FontResource } from './schema';

export interface FontFaceSource {
  /** CSS `src` 写法，如 `url("https://…/a.woff2")` */
  src: string;
  fontStyle: string;
  fontWeight: string;
}

export interface FontOption {
  fontFamily: string;
  /** 显示名称 */
  name: string;
  /** 预览图地址 */
  img?: string;
  /** document：已写入文档；catalog：来自字体目录；external：文字正在使用，但没有字体地址，依赖系统或业务侧提供 */
  source: 'document' | 'catalog' | 'external';
}

const GENERIC_FAMILIES = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui']);

/** 拆开 `"A", B` 形式的字体列表 */
export const parseFontFamilies = (value: string): string[] =>
  value
    .split(',')
    .map(name => name.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);

/** 字体的全部字形文件；没有地址时返回空数组 */
export function getFontSources(font: FontResource): FontFaceSource[] {
  if (Array.isArray(font.styles) && font.styles.length > 0) {
    return font.styles
      .filter(style => typeof style?.src === 'string' && style.src)
      .map(style => ({ src: style.src, fontStyle: String(style.fontStyle ?? 'normal'), fontWeight: String(style.fontWeight ?? 'normal') }));
  }
  return font.url ? [{ src: `url(${JSON.stringify(font.url)})`, fontStyle: 'normal', fontWeight: 'normal' }] : [];
}

/** 元素（含组内文字与局部样式）用到的字体名 */
export function collectFontFamilies(elements: readonly DesignElement[]): Set<string> {
  const families = new Set<string>();
  const visit = (el: DesignElement) => {
    if (el.type === 'group') el.children.forEach(visit);
    if (el.type !== 'text') return;
    for (const value of [el.fontFamily, ...(el.styles ?? []).map(range => range.style.fontFamily)]) {
      if (value) parseFontFamilies(value).forEach(name => families.add(name));
    }
  };
  elements.forEach(visit);
  return families;
}

/** 文字已使用、字体目录中有、但尚未写入文档的字体 */
export function getMissingFonts(doc: EditorDocument, catalog: readonly FontResource[]): FontResource[] {
  if (catalog.length === 0) return [];
  const used = collectFontFamilies(doc.pages.flatMap(page => page.children));
  const existing = new Set(doc.fonts.map(font => font.fontFamily));
  return catalog.filter(font => used.has(font.fontFamily) && !existing.has(font.fontFamily));
}

/** 可选字体：文档内的在前，其次是字体目录，最后是正在使用但来源未知的字体 */
export function listFonts(doc: EditorDocument, catalog: readonly FontResource[]): FontOption[] {
  const options = new Map<string, FontOption>();
  const add = (font: FontResource, source: FontOption['source']) => {
    if (!font.fontFamily || options.has(font.fontFamily)) return;
    options.set(font.fontFamily, { fontFamily: font.fontFamily, name: font.name || font.fontFamily, ...(font.img ? { img: font.img } : {}), source });
  };
  doc.fonts.forEach(font => add(font, 'document'));
  catalog.forEach(font => add(font, 'catalog'));
  for (const fontFamily of collectFontFamilies(doc.pages.flatMap(page => page.children))) {
    if (!GENERIC_FAMILIES.has(fontFamily)) add({ fontFamily }, 'external');
  }
  return [...options.values()];
}
