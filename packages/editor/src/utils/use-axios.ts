/**
 * 具体的请求拦截器和响应拦截器
 */
import axios from 'axios';
import { getToken } from '../model/store';

const instance = axios.create({
  timeout: 60000,
});

// 请求拦截器
instance.interceptors.request.use(
  config => {
    const token = getToken();
    if (token.value) {
      config.headers.Authorization = `Bearer ${token.value}`;
    }

    return config;
  },
  error => Promise.reject(error)
);

// 响应拦截器
instance.interceptors.response.use(
  response => {
    const { data } = response;

    if (data && data.statusCode && data.statusCode <= 201) {
      return data;
    }

    const error = new Error(response.data.message || 'An error occurred');

    return Promise.reject(error);
  },
  error => Promise.reject(error)
);

export default instance;
