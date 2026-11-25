import type { FONT } from './load';

/** 从 fabric JSON 里抽出 textbox 使用的 fontFamily */
export const getJSONFontFamily = (objects: any[]): FONT[] => {
  const fontsList: FONT[] = [];
  if (!objects) return [];

  for (const item of objects) {
    if (item.type.toLowerCase() === 'group') {
      const fontAry = getJSONFontFamily(item.objects);
      fontsList.push(...fontAry);
    }

    if (item.type.toLowerCase() === 'textbox') {
      if (!fontsList.some(font => font.fontFamily === item.fontFamily)) {
        fontsList.push({
          fontFamily: item.fontFamily,
        });
      }
    }
  }

  return fontsList;
};
