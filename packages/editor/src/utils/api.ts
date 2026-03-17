/**
 * 后台的接口汇总
 */

export const URL = 'http://219.151.185.37:9003'; // 正式环境
// export const URL = 'http://localhost:9003'; // 本地环境
export const API = `${URL}/api`;
export const getAPI = () => URL + '/api';

export const URLS: Record<string, (...args: any[]) => string> = {
  // 获取字体列表
  fontList: () => `${getAPI()}/fonts`,
  // 模板列表
  templateList: () => `${getAPI()}/templates/list`,
  // 模板详情
  templateDetail: (id: string) => `${getAPI()}/templates/detail/${id}`,
  // 上传图片
  uploadImage: () => `${getAPI()}/images/upload`,
  // psd解析
  psdParse: () => `${getAPI()}/psd/parser`,
};

export const getFontList = () => URLS.fontList();
export const templateList = () => URLS.templateList();
export const templateDetail = (id: string) => URLS.templateDetail(id);
export const uploadImage = () => URLS.uploadImage();
export const psdParse = () => URLS.psdParse();

export const setAPI = (o: string, t: (...args: any[]) => string) => {
  URLS[o] = t;
};
