import { createEmptyDocument, createTextElement } from '@ydesign/core';
import { unitToPx } from '@ydesign/react-editor/utils/unit';
import { v4 as uuid } from 'uuid';

function positive(value: string | null, fallback: number) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
}

/** 用初始文档打开新海报，不产生编辑历史或自动保存事件。 */
export function createPoster(params: URLSearchParams) {
  const unit = params.get('unit') || 'px';
  const dpi = positive(params.get('dpi'), 72);
  const pixels = (key: string) => Math.max(1, Math.round(unitToPx({ unitVal: positive(params.get(key), 1000), unit, dpi })));
  const width = pixels('width');
  const height = pixels('height');
  let background = '#ffffff';
  try {
    const color = JSON.parse(params.get('createInfo') || '{}')?.bg?.backgroundColor;
    if (typeof color === 'string' && color) background = color;
  } catch {
    // 可选的背景参数不影响创建。
  }

  const document = createEmptyDocument({ width, height, background });
  document.unit = unit;
  document.dpi = dpi;
  const page = document.pages[0];
  const open = params.get('open');
  if (open) {
    // 旧链接额外编码过一次。已是 URL 时保留路径、签名参数内的转义字符。
    const src = /^(https?|blob|data)%3a/i.test(open) ? decodeURIComponent(open) : open;
    page.children.push({
      id: uuid(), type: 'image', src, x: 0, y: 0, width, height,
      rotation: 0, scaleX: 1, scaleY: 1, visible: true, locked: false, opacity: 1,
    });
  } else {
    const fontSize = Math.min(44 * (width + height) / 2160, Math.min(width, height) / 3);
    page.children.push(createTextElement({
      id: uuid(), fontFamily: 'Roboto', text: '双击编辑文字', fontSize,
      x: width / 4, y: (height - fontSize) / 2, width: width / 2,
    }));
  }
  return document;
}
