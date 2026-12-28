import { getFontSources, parseFontFamilies, type FontFaceSource } from '../models/fonts';
import type { FontResource, TextElement } from '../models/schema';

/** 浏览器的字体表是页面级的，多个编辑器共用；同名字体以最后注册的为准 */
const registry = new Map<string, { key: string; sources: FontFaceSource[]; faces: FontFace[] }>();

/** 注册字体但不下载，文字用到时才加载。返回是否有变化 */
export function registerFontFaces(fonts: readonly FontResource[]): boolean {
  if (typeof document === 'undefined' || typeof FontFace === 'undefined' || !document.fonts?.add) return false;
  let changed = false;
  for (const font of fonts) {
    const sources = getFontSources(font);
    if (typeof font.fontFamily !== 'string' || sources.length === 0) continue;
    const key = JSON.stringify(sources);
    const prev = registry.get(font.fontFamily);
    if (prev?.key === key) continue;
    prev?.faces.forEach(face => document.fonts.delete(face));
    const faces = sources.map(({ src, fontStyle, fontWeight }) => new FontFace(font.fontFamily, src, { style: fontStyle, weight: fontWeight }));
    faces.forEach(face => document.fonts.add(face));
    registry.set(font.fontFamily, { key, sources, faces });
    changed = true;
  }
  return changed;
}

const toCssFamily = (value: string) =>
  parseFontFamilies(value)
    .map(name => JSON.stringify(name))
    .join(', ');

/** 文字（含局部样式）用到的 CSS font 写法 */
export function getFontQueries(el: TextElement): string[] {
  const queries = [{}, ...(el.styles ?? []).map(range => range.style)].map(style => {
    const { fontStyle, fontWeight, fontFamily } = { ...el, ...style };
    return `${fontStyle ?? 'normal'} ${fontWeight ?? 'normal'} 16px ${toCssFamily(fontFamily)}`;
  });
  return [...new Set(queries)];
}

export function isFontReady(query: string, text: string): boolean {
  try {
    return document.fonts?.check(query, text) ?? true;
  } catch {
    // 无效的字体写法无法加载，按后备字体处理
    return true;
  }
}

export async function loadFontFace(fontFamily: string): Promise<void> {
  await document.fonts?.load(`16px ${toCssFamily(fontFamily)}`);
}

const toDataUrl = async (url: string): Promise<string> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};

/**
 * 生成 SVG 内的字体声明。`embed` 为真时内嵌字体文件，离线或跨站打开也能正常显示；
 * 否则（或下载失败时）使用绝对地址。
 */
export async function getFontFaceCss(families: Iterable<string>, embed: boolean): Promise<string> {
  const rules = [...families].flatMap(family => (registry.get(family)?.sources ?? []).map(source => ({ family, ...source })));
  const css = await Promise.all(
    rules.map(async ({ family, src, fontStyle, fontWeight }) => {
      let resolved = src;
      for (const [match, , url] of src.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)) {
        const absolute = new URL(url, document.baseURI).href;
        const target = embed && !absolute.startsWith('data:') ? await toDataUrl(absolute).catch(() => absolute) : absolute;
        resolved = resolved.replace(match, () => `url(${JSON.stringify(target)})`);
      }
      return `@font-face { font-family: ${JSON.stringify(family)}; src: ${resolved}; font-style: ${fontStyle}; font-weight: ${fontWeight}; }`;
    })
  );
  return css.join('\n');
}
