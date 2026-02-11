export function svgToURL(svg: string): string {
  return 'data:image/svg+xml;base64,' + window.btoa(unescape(encodeURIComponent(svg)));
}
