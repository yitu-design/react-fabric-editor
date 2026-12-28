/**
 * 具体的请求拦截器和响应拦截器
 */
import axios from 'axios';

/** 接入宿主的登录态；默认不启用云端保存和团队字体。 */
export function getAccessToken(): string | undefined {
  return undefined;
}

// 通用 API 响应格式
export interface ApiResponse<T = any> {
  status: number;
  result: T;
}

const instance = axios.create({
  timeout: 160000,
});

// 请求拦截器
instance.interceptors.request.use(
  config => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  error => Promise.reject(error)
);

// 响应拦截器
instance.interceptors.response.use(
  response => {
    const { data } = response;

    // 兼容 statusCode 和 status 两种格式
    const code = data?.statusCode ?? data?.status;
    if (code !== undefined && code !== null) {
      // 业务状态码存在时，以业务状态码为准
      if (code >= 200 && code <= 201) {
        return data;
      }
      // 业务状态码非成功，reject
      const msg = data?.result?.message || data?.message || 'An error occurred';
      return Promise.reject(new Error(msg));
    }

    // 兜底：无业务状态码时，HTTP 状态码 2xx 且有 data 直接返回
    if (response.status >= 200 && response.status < 300 && data) {
      return data;
    }

    const error = new Error(data?.message || 'An error occurred');
    return Promise.reject(error);
  },
  error => {
    // HTTP 4xx/5xx：从响应体提取业务错误信息
    const data = error?.response?.data;
    const msg = data?.result?.message || data?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(msg));
  }
);

export default instance;
