/**
 * 语义 token 名称常量
 *
 * 仅在 JS 里需要"读 token 值"时使用——绝大多数场景都应直接用 CSS：
 *   color: var(--ydl-color-text);
 *
 * 这里把每个 token 的"CSS 变量名"和"var() 表达式"都导出，
 * 方便 styled-components / inline style 等场景使用。
 */

const cssVar = (name: string) => `var(--${name})`;

const def = <T extends string>(varName: T) => ({
  /** CSS 变量名（不含 var()），如 "--ydl-color-text" */
  varName: `--${varName}` as `--${T}`,
  /** CSS var() 表达式，如 "var(--ydl-color-text)"，可直接赋给 style.color */
  css: cssVar(varName) as string,
});

export const tokens = {
  color: {
    bgLayout: def('ydl-color-bg-layout'),
    bgContainer: def('ydl-color-bg-container'),
    bgElevated: def('ydl-color-bg-elevated'),
    bgMask: def('ydl-color-bg-mask'),

    fill: def('ydl-color-fill'),
    fillSecondary: def('ydl-color-fill-secondary'),
    fillTertiary: def('ydl-color-fill-tertiary'),
    fillQuaternary: def('ydl-color-fill-quaternary'),

    text: def('ydl-color-text'),
    textSecondary: def('ydl-color-text-secondary'),
    textTertiary: def('ydl-color-text-tertiary'),
    textQuaternary: def('ydl-color-text-quaternary'),

    border: def('ydl-color-border'),
    borderSecondary: def('ydl-color-border-secondary'),

    primary: def('ydl-color-primary'),
    primaryHover: def('ydl-color-primary-hover'),
    primaryActive: def('ydl-color-primary-active'),
    primaryBg: def('ydl-color-primary-bg'),
    primaryBgHover: def('ydl-color-primary-bg-hover'),
    primaryBorder: def('ydl-color-primary-border'),
    primaryText: def('ydl-color-primary-text'),
    primaryFg: def('ydl-color-primary-fg'),

    success: def('ydl-color-success'),
    warning: def('ydl-color-warning'),
    error: def('ydl-color-error'),
    info: def('ydl-color-info'),
  },
  radius: {
    xs: def('ydl-radius-xs'),
    sm: def('ydl-radius-sm'),
    md: def('ydl-radius-md'),
    lg: def('ydl-radius-lg'),
    xl: def('ydl-radius-xl'),
  },
  spacing: {
    xxs: def('ydl-spacing-xxs'),
    xs: def('ydl-spacing-xs'),
    sm: def('ydl-spacing-sm'),
    md: def('ydl-spacing-md'),
    lg: def('ydl-spacing-lg'),
    xl: def('ydl-spacing-xl'),
    xxl: def('ydl-spacing-xxl'),
  },
  fontSize: {
    xs: def('ydl-font-size-xs'),
    sm: def('ydl-font-size-sm'),
    base: def('ydl-font-size'),
    lg: def('ydl-font-size-lg'),
    xl: def('ydl-font-size-xl'),
    heading1: def('ydl-font-size-heading-1'),
    heading2: def('ydl-font-size-heading-2'),
    heading3: def('ydl-font-size-heading-3'),
  },
  shadow: {
    sm: def('ydl-shadow-sm'),
    base: def('ydl-shadow'),
    lg: def('ydl-shadow-lg'),
    popover: def('ydl-shadow-popover'),
  },
  duration: {
    fast: def('ydl-duration-fast'),
    base: def('ydl-duration'),
    slow: def('ydl-duration-slow'),
  },
  easing: {
    out: def('ydl-easing-out'),
    inOut: def('ydl-easing-in-out'),
  },
  z: {
    popover: def('ydl-z-popover'),
    dropdown: def('ydl-z-dropdown'),
    modal: def('ydl-z-modal'),
    tooltip: def('ydl-z-tooltip'),
    toolbar: def('ydl-z-toolbar'),
    sideMask: def('ydl-z-side-mask'),
  },
  controlHeight: {
    sm: def('ydl-control-height-sm'),
    base: def('ydl-control-height'),
    lg: def('ydl-control-height-lg'),
  },
} as const;

export type Tokens = typeof tokens;
