/**
 * api合集
 */
import { getKey } from './validate-key';

export const URL = 'https://api.hkzservice.com';
export const API = 'https://api.hkzservice.com/api';
export const getAPI = () => URL + '/api';

export const URLS = {};
export const setAPI = (key: string, url: string) => {
  URLS[key] = url;
};

// 临时接口
export const getGoogleFontsListAPI = () => `${getAPI()}/get-google-fonts?KEY=${getKey()}`;
export const getGoogleFontImage = (e) => {
  var t, o, s;
  return `${URL}/google-fonts-previews/black/${((t = e), (o = ' '), (s = '-'), t.replace(new RegExp(o, 'g'), s))}.png`;
};
