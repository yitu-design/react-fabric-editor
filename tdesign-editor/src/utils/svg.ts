export function svgToURL(e) {
  return 'data:image/svg+xml;base64,' + window.btoa(unescape(encodeURIComponent(e)));
}
