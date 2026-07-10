/**
 * 可注入的业务 API 钩子 —— SDK 参考实现通过此处对接上传 / 消除笔等后端能力。
 * 业务方在 App 入口调用 setImageUpload / setInpaintApi 即可，无需把 api.ts 放进 SDK。
 */

export type ImageUploadResult = { url: string; width?: number; height?: number };
export type ImageUploadFn = (file: File) => Promise<ImageUploadResult | string>;

export type InpaintParams = {
  imageFile: File | Blob;
  maskFile?: File | Blob;
  sync?: boolean;
  rectangles?: Array<{ x: number; y: number; width: number; height: number }>;
};

export type InpaintRequest = {
  method?: string;
  url: string;
  data: FormData;
};

export type InpaintRequestFn = (req: InpaintRequest) => Promise<unknown>;
export type InpaintApiFn = (params: InpaintParams) => InpaintRequest;

let imageUploadFn: ImageUploadFn | null = null;
let inpaintApiFn: InpaintApiFn | null = null;
let inpaintRequestFn: InpaintRequestFn | null = null;

export function setImageUpload(fn: ImageUploadFn | null) {
  imageUploadFn = fn;
}

export function getImageUpload(): ImageUploadFn | null {
  return imageUploadFn;
}

export function setInpaintApi(apiFn: InpaintApiFn | null, requestFn: InpaintRequestFn | null = null) {
  inpaintApiFn = apiFn;
  inpaintRequestFn = requestFn;
}

export async function callInpaint(params: InpaintParams): Promise<unknown> {
  if (!inpaintApiFn || !inpaintRequestFn) {
    throw new Error('Inpaint API 未配置。请在业务层调用 setInpaintApi()。');
  }
  const req = inpaintApiFn(params);
  return inpaintRequestFn({
    method: req.method || 'POST',
    url: req.url,
    data: req.data,
  });
}
