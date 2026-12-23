import { observable, type IObservableArray } from 'mobx';
import type { FONT } from '@ydesign/core/legacy';

/** 字体库：团队/公共字体目录。当前设计稿用到的字体在 store.fonts。 */
export const globalFonts: IObservableArray<FONT> = observable([]);

export function addGlobalFont(font: FONT) {
  globalFonts.push(font);
}

export function removeGlobalFont(fontFamily: string) {
  const index = globalFonts.findIndex(font => font.fontFamily === fontFamily);
  if (index !== -1) {
    globalFonts.splice(index, 1);
  }
}

export function replaceGlobalFonts(fonts: Array<FONT>) {
  globalFonts.replace(fonts);
}
