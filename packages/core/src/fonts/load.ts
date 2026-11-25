/** 字体配置。React 侧的字体目录是 MobX 数组，这一层只负责把字体注入页面并等到可用。 */
export type FONT = {
  fontFamily: string;
  url?: string;
  img?: string;
  name?: string;
  styles?: Array<{
    src: string;
    fontStyle?: string;
    fontWeight?: string;
  }>;
};

const TEST_STRING = 'Some test text;?#D-ПРИВЕТ!1230o9u8i7y6t5r4e3w2q1';

let measureCanvas: HTMLCanvasElement | null = null;

function measureFontWidth(fontFamily: string, fallbackFont = 'Arial', fontStyle = 'normal', fontWeight = 'normal'): number {
  if (!measureCanvas) {
    measureCanvas = document.createElement('canvas');
  }
  const ctx = measureCanvas.getContext('2d')!;
  ctx.font = `${fontStyle} ${fontWeight} 40px '${fontFamily}', ${fallbackFont}`;
  return ctx.measureText(TEST_STRING).width;
}

const loadedFontsCache: Record<string, boolean> = { Arial: true };

/** 检查字体是否已加载 */
export const isFontLoaded = (fontFamily: string): boolean => !!loadedFontsCache[fontFamily];

const DEFAULT_TIMEOUT = 6000;
const POLL_INTERVAL = 60;

let onFontLoadTimeout: (message: string) => void = () => {};

/** 设置字体加载超时回调 */
export const setFontLoadTimeoutCallback = (callback: (message: string) => void): void => {
  onFontLoadTimeout = callback;
};

let getTimeout = (): number => DEFAULT_TIMEOUT;

export const setTimeoutGetter = (getter: () => number): void => {
  getTimeout = getter;
};

/**
 * 加载字体并等待其可用。
 * 优先使用 document.fonts.load()，失败后轮询测宽。
 */
export async function loadFont(fontFamily: string, fontStyle: string = 'normal', fontWeight: string = 'normal'): Promise<void> {
  if (loadedFontsCache[fontFamily]) {
    return;
  }

  const hasFontLoadingAPI = !!document.fonts?.load;
  const arialWidth = measureFontWidth('Arial', 'Arial', fontStyle, fontWeight);

  if (hasFontLoadingAPI) {
    try {
      await document.fonts.load(`${fontWeight} ${fontStyle} 16px '${fontFamily}'`);
      const targetWidth = measureFontWidth(fontFamily, 'Arial', fontStyle, fontWeight);
      if (targetWidth !== arialWidth) {
        loadedFontsCache[fontFamily] = true;
        return;
      }
    } catch {
      // API 失败，降级到轮询
    }
  }

  const timesWidth = measureFontWidth('Times', 'Times', fontStyle, fontWeight);
  const initialWidthWithArial = measureFontWidth(fontFamily, 'Arial', fontStyle, fontWeight);
  const maxAttempts = Math.min(DEFAULT_TIMEOUT, getTimeout()) / POLL_INTERVAL;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const currentWidthWithArial = measureFontWidth(fontFamily, 'Arial', fontStyle, fontWeight);
    const currentWidthWithTimes = measureFontWidth(fontFamily, 'Times', fontStyle, fontWeight);

    const widthChanged =
      currentWidthWithArial !== initialWidthWithArial || currentWidthWithArial !== arialWidth || currentWidthWithTimes !== timesWidth;

    if (widthChanged) {
      await sleep(POLL_INTERVAL);
      loadedFontsCache[fontFamily] = true;
      return;
    }

    await sleep(POLL_INTERVAL);
  }

  const message = `Timeout for loading font "${fontFamily}". Is it a correct font family?`;
  console.warn(message);
  onFontLoadTimeout(message);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

const injectedFontsCache: Record<string, boolean> = {};
let fontStyleElement: HTMLStyleElement | null = null;

function getFontStyleSheet(): CSSStyleSheet {
  if (!fontStyleElement) {
    fontStyleElement = document.getElementById('custom-font-style') as HTMLStyleElement;
    if (!fontStyleElement) {
      fontStyleElement = document.createElement('style');
      fontStyleElement.id = 'custom-font-style';
      document.head.appendChild(fontStyleElement);
    }
  }
  return fontStyleElement.sheet!;
}

/** 通过动态 @font-face 注入自定义字体 */
export function injectCustomFont(font: FONT): void {
  const { fontFamily, url, styles } = font;

  if (injectedFontsCache[fontFamily]) {
    return;
  }

  if (!url && !styles) {
    return;
  }

  const fontStyles = styles || (url ? [{ src: `url("${url}")` }] : []);
  const sheet = getFontStyleSheet();

  fontStyles.forEach(style => {
    const rule = `
      @font-face {
        font-family: '${fontFamily}';
        src: ${style.src};
        font-style: ${style.fontStyle || 'normal'};
        font-weight: ${style.fontWeight || 'normal'};
        font-display: swap;
      }
    `;
    sheet.insertRule(rule, sheet.cssRules.length);
  });

  injectedFontsCache[fontFamily] = true;
}

const injectedGoogleFontsCache: Record<string, boolean> = {};
let googleFontsVariants = '400,400italic,700,700italic';

/** 设置 Google Fonts 字体变体，如 '400,700,900' */
export function setGoogleFontsVariants(variants: string): void {
  googleFontsVariants = variants;
}

export function getGoogleFontsVariants(): string {
  return googleFontsVariants;
}

export function getGoogleFontsUrl(fontFamily: string): string {
  const encodedFamily = fontFamily.replace(/ /g, '+');
  return `https://fonts.googleapis.com/css?family=${encodedFamily}:${googleFontsVariants}`;
}

/** 通过 <link> 注入 Google 字体 */
export function injectGoogleFont(fontFamily: string): void {
  if (injectedGoogleFontsCache[fontFamily]) {
    return;
  }

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.type = 'text/css';
  link.href = getGoogleFontsUrl(fontFamily);
  document.head.appendChild(link);
  injectedGoogleFontsCache[fontFamily] = true;
}
