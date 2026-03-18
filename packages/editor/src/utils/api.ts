/**
 * 后台的接口汇总
 */

export const URL = 'http://219.151.185.37:9003'; // 正式环境
// export const URL = 'http://localhost:9003'; // 本地环境
export const API = `${URL}/api`;
export const getAPI = () => URL + '/api';

type UrlResult = { method?: string; url: string; data?: Record<string, any> };

export const URLS: Record<string, (...args: any[]) => UrlResult> = {
  // 获取字体列表
  fontList: () => {
    return {
      url: `${getAPI()}/fonts`,
    };
  },
  // 模板列表
  templateList: () => {
    return {
      url: `${getAPI()}/templates/list`,
    };
  },
  // 模板详情
  templateDetail: (id: string) => {
    return {
      url: `${getAPI()}/templates/detail/${id}`,
    };
  },
  // 上传图片
  uploadImage: () => {
    return {
      url: `${getAPI()}/images/upload`,
    };
  },
  // psd解析
  psdParse: () => {
    return {
      url: `${getAPI()}/psd/parser`,
    };
  },
  // 创建作图记录
  createRecord: () => {
    return {
      url: `${getAPI()}/records/create`,
    };
  },
  // 获取个人资产的模板数据
  resourcesDetail: (id: string, type: string) => {
    return {
      method: 'POST',
      url: `${getAPI()}/resources/detail`,
      data: {
        type: type,
        id: id,
      },
    };
  },
};

export const getFontList = () => URLS.fontList();
export const templateList = () => URLS.templateList();
export const templateDetail = (id: string) => URLS.templateDetail(id);
export const uploadImage = () => URLS.uploadImage();
export const psdParse = () => URLS.psdParse();
export const resourcesDetail = (id: string, type: string) => URLS.resourcesDetail(id, type);

export const setAPI = (o: string, t: (...args: any[]) => UrlResult) => {
  URLS[o] = t;
};
