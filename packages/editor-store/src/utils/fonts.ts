import * as mobx from 'mobx';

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

// 全局字体列表
export const globalFonts: mobx.IObservableArray<FONT> = mobx.observable([]);

// 添加单个字体到全局
export function addGlobalFont(font: FONT) {
  globalFonts.push(font);
}

// 从全局字体中移除
export function removeGlobalFont(fontFamily: string) {
  const o = globalFonts.findIndex(o => o.fontFamily === fontFamily);
  -1 !== o && globalFonts.splice(o, 1);
}

// 替换全局字体
export function replaceGlobalFonts(fonts: Array<FONT>) {
  globalFonts.replace(fonts);
}

// 用于字体检测的测试字符串（包含多种字符以提高准确性）
const TEST_STRING = 'Some test text;?#D-ПРИВЕТ!1230o9u8i7y6t5r4e3w2q1';

// 复用的离屏 canvas
let measureCanvas: HTMLCanvasElement | null = null;

/**
 * 测量指定字体渲染文本的宽度
 * 用于检测字体是否加载成功（比较目标字体与后备字体的宽度差异）
 */
function measureFontWidth(fontFamily: string, fallbackFont = 'Arial', fontStyle = 'normal', fontWeight = 'normal'): number {
  if (!measureCanvas) {
    measureCanvas = document.createElement('canvas');
  }
  const ctx = measureCanvas.getContext('2d')!;
  ctx.font = `${fontStyle} ${fontWeight} 40px '${fontFamily}', ${fallbackFont}`;
  return ctx.measureText(TEST_STRING).width;
}

// 已加载字体缓存（Arial 为系统默认字体，始终可用）
const loadedFontsCache: Record<string, boolean> = { Arial: true };

/**
 * 检查字体是否已加载
 */
export const isFontLoaded = (fontFamily: string): boolean => !!loadedFontsCache[fontFamily];

// 默认超时时间（毫秒）
const DEFAULT_TIMEOUT = 6000;
// 轮询间隔（毫秒）
const POLL_INTERVAL = 60;

/**
 * 字体加载超时回调（可自定义）
 */
let onFontLoadTimeout: (message: string) => void = () => {};

/**
 * 设置字体加载超时回调
 */
export const setFontLoadTimeoutCallback = (callback: (message: string) => void): void => {
  onFontLoadTimeout = callback;
};

/**
 * 获取超时时间（可被覆盖）
 */
let getTimeout = (): number => DEFAULT_TIMEOUT;

export const setTimeoutGetter = (getter: () => number): void => {
  getTimeout = getter;
};

/**
 * 加载字体并等待其可用
 *
 * 策略：
 * 1. 优先使用 document.fonts.load() API（现代浏览器）
 * 2. 降级方案：轮询检测字体宽度变化
 *
 * @param fontFamily - 字体名称
 * @param fontStyle - 字体样式 (normal/italic)
 * @param fontWeight - 字体粗细 (normal/bold/100-900)
 */
export async function loadFont(fontFamily: string, fontStyle: string = 'normal', fontWeight: string = 'normal'): Promise<void> {
  // 已加载则跳过
  if (loadedFontsCache[fontFamily]) {
    return;
  }

  // 检测是否支持 Font Loading API
  const hasFontLoadingAPI = !!document.fonts?.load;

  // 基准宽度：使用 Arial 渲染的宽度
  const arialWidth = measureFontWidth('Arial', 'Arial', fontStyle, fontWeight);

  // 优先使用现代 API
  if (hasFontLoadingAPI) {
    try {
      await document.fonts.load(`${fontWeight} ${fontStyle} 16px '${fontFamily}'`);
      // 检测字体是否真的加载成功（宽度不同于后备字体）
      const targetWidth = measureFontWidth(fontFamily, 'Arial', fontStyle, fontWeight);
      if (targetWidth !== arialWidth) {
        loadedFontsCache[fontFamily] = true;
        return;
      }
    } catch {
      // API 失败，降级到轮询
    }
  }

  // 降级方案：轮询检测宽度变化
  const timesWidth = measureFontWidth('Times', 'Times', fontStyle, fontWeight);
  const initialWidthWithArial = measureFontWidth(fontFamily, 'Arial', fontStyle, fontWeight);

  const maxAttempts = Math.min(DEFAULT_TIMEOUT, getTimeout()) / POLL_INTERVAL;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const currentWidthWithArial = measureFontWidth(fontFamily, 'Arial', fontStyle, fontWeight);
    const currentWidthWithTimes = measureFontWidth(fontFamily, 'Times', fontStyle, fontWeight);

    // 宽度发生变化，说明字体已加载
    const widthChanged =
      currentWidthWithArial !== initialWidthWithArial || currentWidthWithArial !== arialWidth || currentWidthWithTimes !== timesWidth;

    if (widthChanged) {
      await sleep(POLL_INTERVAL); // 等待渲染稳定
      loadedFontsCache[fontFamily] = true;
      return;
    }

    await sleep(POLL_INTERVAL);
  }

  // 超时警告
  const message = `Timeout for loading font "${fontFamily}". Is it a correct font family?`;
  console.warn(message);
  onFontLoadTimeout(message);
}

/**
 * 延迟工具函数
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// 已注入的字体缓存
const injectedFontsCache: Record<string, boolean> = {};

// 字体样式表元素（复用）
let fontStyleElement: HTMLStyleElement | null = null;

/**
 * 获取或创建字体样式表
 */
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

/**
 * 注入自定义字体到页面
 * 通过动态创建 @font-face 规则实现
 *
 * @param font - 字体配置对象
 */
export function injectCustomFont(font: FONT): void {
  const { fontFamily, url, styles } = font;

  // 已注入则跳过
  if (injectedFontsCache[fontFamily]) {
    return;
  }

  // 没有字体源则跳过
  if (!url && !styles) {
    return;
  }

  // 构建字体样式数组
  const fontStyles = styles || (url ? [{ src: `url("${url}")` }] : []);

  const sheet = getFontStyleSheet();

  // 注入 @font-face 规则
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

// ==================== Google Fonts ====================

// 已注入的 Google 字体缓存
const injectedGoogleFontsCache: Record<string, boolean> = {};

// Google Fonts 字体变体配置
let googleFontsVariants = '400,400italic,700,700italic';

/**
 * 设置 Google Fonts 字体变体
 * @param variants - 变体字符串，如 '400,700,900'
 */
export function setGoogleFontsVariants(variants: string): void {
  googleFontsVariants = variants;
}

/**
 * 获取当前 Google Fonts 字体变体配置
 */
export function getGoogleFontsVariants(): string {
  return googleFontsVariants;
}

/**
 * 生成 Google Fonts CSS URL
 * @param fontFamily - 字体名称
 */
export function getGoogleFontsUrl(fontFamily: string): string {
  const encodedFamily = fontFamily.replace(/ /g, '+');
  return `https://fonts.googleapis.com/css?family=${encodedFamily}:${googleFontsVariants}`;
}

/**
 * 注入 Google 字体到页面
 * 通过动态创建 <link> 标签加载 Google Fonts CSS
 *
 * @param fontFamily - 字体名称
 */
export function injectGoogleFont(fontFamily: string): void {
  // 已注入则跳过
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
