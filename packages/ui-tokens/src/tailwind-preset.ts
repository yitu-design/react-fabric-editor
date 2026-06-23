/**
 * Tailwind v4 preset
 *
 * 在使用方的 CSS 入口（如 globals.css）里：
 *
 *   @import 'tailwindcss';
 *   @import '@ydesign/ui-tokens/style.css';
 *   @config '@ydesign/ui-tokens/tailwind-preset';
 *
 * 之后即可：
 *   <div class="bg-bg-container text-text border-border">
 *
 * 这些 utility 类会读取 CSS variables，深色模式自动跟随 :root 上的 [data-theme]。
 */

const config = {
  theme: {
    extend: {
      colors: {
        // 背景
        'bg-layout': 'var(--ydl-color-bg-layout)',
        'bg-container': 'var(--ydl-color-bg-container)',
        'bg-elevated': 'var(--ydl-color-bg-elevated)',
        'bg-mask': 'var(--ydl-color-bg-mask)',

        // 填充
        fill: 'var(--ydl-color-fill)',
        'fill-secondary': 'var(--ydl-color-fill-secondary)',
        'fill-tertiary': 'var(--ydl-color-fill-tertiary)',
        'fill-quaternary': 'var(--ydl-color-fill-quaternary)',

        // 文字
        text: 'var(--ydl-color-text)',
        'text-secondary': 'var(--ydl-color-text-secondary)',
        'text-tertiary': 'var(--ydl-color-text-tertiary)',
        'text-quaternary': 'var(--ydl-color-text-quaternary)',

        // 边框
        border: 'var(--ydl-color-border)',
        'border-secondary': 'var(--ydl-color-border-secondary)',

        // 品牌
        primary: 'var(--ydl-color-primary)',
        'primary-hover': 'var(--ydl-color-primary-hover)',
        'primary-active': 'var(--ydl-color-primary-active)',
        'primary-bg': 'var(--ydl-color-primary-bg)',
        'primary-bg-hover': 'var(--ydl-color-primary-bg-hover)',
        'primary-border': 'var(--ydl-color-primary-border)',
        'primary-text': 'var(--ydl-color-primary-text)',

        // 功能
        success: 'var(--ydl-color-success)',
        warning: 'var(--ydl-color-warning)',
        error: 'var(--ydl-color-error)',
        info: 'var(--ydl-color-info)',
      },
      borderRadius: {
        xs: 'var(--ydl-radius-xs)',
        sm: 'var(--ydl-radius-sm)',
        DEFAULT: 'var(--ydl-radius-md)',
        md: 'var(--ydl-radius-md)',
        lg: 'var(--ydl-radius-lg)',
        xl: 'var(--ydl-radius-xl)',
      },
      boxShadow: {
        sm: 'var(--ydl-shadow-sm)',
        DEFAULT: 'var(--ydl-shadow)',
        lg: 'var(--ydl-shadow-lg)',
        popover: 'var(--ydl-shadow-popover)',
      },
      transitionTimingFunction: {
        out: 'var(--ydl-easing-out)',
        'in-out': 'var(--ydl-easing-in-out)',
      },
      transitionDuration: {
        fast: 'var(--ydl-duration-fast)',
        DEFAULT: 'var(--ydl-duration)',
        slow: 'var(--ydl-duration-slow)',
      },
      zIndex: {
        popover: 'var(--ydl-z-popover)',
        dropdown: 'var(--ydl-z-dropdown)',
        modal: 'var(--ydl-z-modal)',
        tooltip: 'var(--ydl-z-tooltip)',
        toolbar: 'var(--ydl-z-toolbar)',
      },
    },
  },
} as const;

export default config;
export { config };
