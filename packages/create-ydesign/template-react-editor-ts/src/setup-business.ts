/**
 * 业务层 API 注入 —— 将 demo 的后端对接注册到 SDK 参考 Section。
 */
import { setImageUpload, setInpaintApi } from '@ydesign/react-editor/config';
import type { ApiResponse } from './utils/use-axios';
import axios from './utils/use-axios';
import { uploadImage, inpaint } from './utils/api';

export function setupBusinessApi() {
  setImageUpload(async file => {
    const post = uploadImage();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('isTemporary', 'true');
    const res = (await axios.post(post.url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })) as ApiResponse<{ url: string; width: number; height: number }>;
    return res.result;
  });

  setInpaintApi(
    params => {
      const { method, url, data } = inpaint(params);
      return { method, url, data: data as FormData };
    },
    req =>
      axios({
        method: req.method || 'POST',
        url: req.url,
        data: req.data,
      })
  );
}

export { setBaseURL, getBaseURL } from './utils/api';
