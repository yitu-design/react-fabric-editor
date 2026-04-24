/**
 * 后台的接口汇总
 */

let _baseURL = 'http://219.151.185.37:9003'; // 默认正式环境

/**
 * 设置基础 URL，供外部调用以切换后台地址
 * @example setBaseURL('http://localhost:9003')
 */
export const setBaseURL = (url: string) => {
  _baseURL = url.replace(/\/+$/, ''); // 去除末尾斜杠
};

/**
 * 获取当前基础 URL
 */
export const getBaseURL = () => _baseURL;

export const getAPI = () => _baseURL + '/api';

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
      url: `${_baseURL}/api/ai-tools/remove-object/file`,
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
