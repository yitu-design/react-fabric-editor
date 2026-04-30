// let o = 0;
// let t = [];
let r = 3e4;
export const setAssetLoadTimeout = (e: number) => {
  r = e;
};
export const getAssetLoadTimeout = () => r;
let n = 6e3;
export const setFontLoadTimeout = (e: number) => {
  n = e;
};
export const getFontLoadTimeout = () => n;
