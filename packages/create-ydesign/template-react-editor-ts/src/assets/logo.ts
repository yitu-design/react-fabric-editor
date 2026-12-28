/** 默认 Logo（内联 SVG，避免依赖外部资源） */
const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="112" height="28" viewBox="0 0 112 28" fill="none">
  <rect width="28" height="28" rx="7" fill="#18181B"/>
  <path d="M8.5 8L14 15.2V20.5M19.5 8L14 15.2" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="36" y="19.5" fill="#18181B" font-family="system-ui,-apple-system,BlinkMacSystemFont,sans-serif" font-size="16" font-weight="700" letter-spacing="-0.02em">YDesign</text>
</svg>`;

export const DEFAULT_LOGO = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(LOGO_SVG)}`;
