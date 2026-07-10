/**
 * 后台的接口汇总
 */

const PROD_API = 'https://api.yitu-design.com/api';
const DEV_API = 'http://localhost:3000/api';

let _baseURL = import.meta.env.PROD ? PROD_API : DEV_API;

/**
 * 设置 API 根地址（含 /api 路径）
 * @example setBaseURL('http://localhost:3000/api')
 */
export const setBaseURL = (url: string) => {
  _baseURL = url.replace(/\/+$/, '');
};

/**
 * 获取当前 API 根地址
 */
export const getBaseURL = () => _baseURL;

export const getAPI = () => _baseURL;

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
  createRecord: (data: any) => {
    return {
      method: 'POST',
      url: `${getAPI()}/record`,
      data,
    };
  },

  // 修改作图记录
  updateRecord: (id: string, data: any) => {
    return {
      method: 'PATCH',
      url: `${getAPI()}/record/${id}`,
      data,
    };
  },

  // 获取作图记录详情
  recordDetail: (id: string) => {
    return {
      url: `${getAPI()}/record/${id}`,
    };
  },

  // 获取个人资产模板详情
  resourcesDetail: (id: string) => {
    return {
      method: 'POST',
      url: `${getAPI()}/resources/detail`,
      data: {
        type: 'template',
        id: id,
      },
    };
  },

  // 获取团队字体
  teamFontList: () => {
    return {
      url: `${getAPI()}/fonts`,
    };
  },
  // 消除笔处理（remove-object）
  // 后端要求 multipart/form-data：image_file / mask_file / sync / rectangles
  inpaint: (params: {
    imageFile: File | Blob;
    maskFile?: File | Blob;
    sync?: boolean;
    rectangles?: Array<{ x: number; y: number; width: number; height: number }>;
  }) => {
    const formData = new FormData();
    formData.append('image_file', params.imageFile);
    formData.append('sync', params.sync ? 'true' : 'false');
    if (params.maskFile) {
      formData.append('mask_file', params.maskFile);
    }
    if (params.rectangles?.length) {
      formData.append('rectangles', JSON.stringify(params.rectangles));
    }
    return {
      method: 'POST',
      url: `${getAPI()}/ai-tools/remove-object/file`,
      data: formData,
    };
  },
};

export const getFontList = () => URLS.fontList();
export const templateList = () => URLS.templateList();
export const templateDetail = (id: string) => URLS.templateDetail(id);
export const uploadImage = () => URLS.uploadImage();
export const psdParse = () => URLS.psdParse();
export const resourcesDetail = (id: string) => URLS.resourcesDetail(id);
export const recordDetail = (id: string) => URLS.recordDetail(id);
export const createRecord = (data: any) => URLS.createRecord(data);
export const updateRecord = (id: string, data: any) => URLS.updateRecord(id, data);
export const teamFontList = () => URLS.teamFontList();
export const inpaint = (params: {
  imageFile: File | Blob;
  maskFile?: File | Blob;
  sync?: boolean;
  rectangles?: Array<{ x: number; y: number; width: number; height: number }>;
}) => URLS.inpaint(params);

export const setAPI = (o: string, t: (...args: any[]) => UrlResult) => {
  URLS[o] = t;
};
