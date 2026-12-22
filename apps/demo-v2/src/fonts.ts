import type { FontResource } from '@ydesign/core/headless';

const file = (name: string) => `url("/fonts/${name}.woff2")`;

/** 示例字体目录（均为 SIL OFL 开源字体，许可见 public/fonts）；业务项目通常从自己的接口获取 */
export const FONT_CATALOG: FontResource[] = [
  { fontFamily: 'ZCOOL KuaiLe', name: '站酷快乐体', url: '/fonts/zcool-kuaile-400.woff2' },
  { fontFamily: 'Pacifico', url: '/fonts/pacifico-400.woff2' },
  {
    fontFamily: 'Oswald',
    styles: [
      { src: file('oswald-400'), fontWeight: 'normal' },
      { src: file('oswald-700'), fontWeight: 'bold' },
    ],
  },
  {
    fontFamily: 'Playfair Display',
    styles: [
      { src: file('playfair-display-400'), fontWeight: 'normal' },
      { src: file('playfair-display-700'), fontWeight: 'bold' },
    ],
  },
];
