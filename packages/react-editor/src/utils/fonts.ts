import { getFontSources, type FontResource } from '@ydesign/core/headless';

export type FONT = FontResource;
export { addGlobalFont, globalFonts, removeGlobalFont, replaceGlobalFonts } from '../store/global-fonts';

// 保留独立页面使用的字体工具 API。编辑器内的注册和加载由 v2 字体命令负责。
const customFamilies = new Set<string>();
const googleStylesheets = new Map<string, Promise<void>>();
const loadedFamilies = new Set(['Arial']);
let variants = '400,400italic,700,700italic';
let getTimeout = () => 6000;
let onTimeout: (message: string) => void = () => {};

export function setGoogleFontsVariants(value: string) {
  variants = value;
}

export const getGoogleFontsVariants = () => variants;
export const getGoogleFontsUrl = (fontFamily: string) => `https://fonts.googleapis.com/css?family=${fontFamily.replace(/ /g, '+')}:${variants}`;

export function injectGoogleFont(fontFamily: string) {
  if (googleStylesheets.has(fontFamily) || typeof document === 'undefined') return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = getGoogleFontsUrl(fontFamily);
  googleStylesheets.set(fontFamily, new Promise<void>(resolve => {
    link.onload = link.onerror = () => resolve();
  }));
  document.head.appendChild(link);
}

export function injectCustomFont(font: FONT) {
  if (customFamilies.has(font.fontFamily) || typeof document === 'undefined' || typeof FontFace === 'undefined') return;
  const sources = getFontSources(font);
  for (const { src, fontStyle, fontWeight } of sources) {
    document.fonts.add(new FontFace(font.fontFamily, src, { style: fontStyle, weight: fontWeight, display: 'swap' }));
  }
  if (sources.length) customFamilies.add(font.fontFamily);
}

export function setFontLoadTimeoutCallback(callback: (message: string) => void) {
  onTimeout = callback;
}

export function setTimeoutGetter(getter: () => number) {
  getTimeout = getter;
}

export const isFontLoaded = (fontFamily: string) => loadedFamilies.has(fontFamily);

export async function loadFont(fontFamily: string, fontStyle = 'normal', fontWeight = 'normal'): Promise<void> {
  if (isFontLoaded(fontFamily) || typeof document === 'undefined' || !document.fonts) return;
  const load = async () => {
    await googleStylesheets.get(fontFamily);
    const faces = await document.fonts.load(`${fontStyle} ${fontWeight} 16px ${JSON.stringify(fontFamily)}`);
    return faces.length > 0;
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<boolean>(resolve => {
    timer = setTimeout(() => resolve(false), getTimeout());
  });
  try {
    if (await Promise.race([load().catch(() => false), timeout])) loadedFamilies.add(fontFamily);
    else onTimeout(`Timeout for loading font "${fontFamily}". Is it a correct font family?`);
  } finally {
    clearTimeout(timer);
  }
}
