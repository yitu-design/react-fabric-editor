import { pngDensityChunk } from './png';

/**
 * 把 DPI 写入图片文件的元数据，使印刷与排版软件按正确的物理尺寸打开。
 * PNG 写入 pHYs 块，JPEG 修改 JFIF 头；其他格式或无法识别的内容原样返回。
 */
/** PNG 签名（8 字节）+ IHDR 块（25 字节），pHYs 必须位于图像数据之前 */
const PNG_HEADER_SIZE = 33;

export async function embedDpi(blob: Blob, dpi: number): Promise<Blob> {
  // 只读取文件头，大图不会整份复制到内存
  const head = new Uint8Array(await blob.slice(0, PNG_HEADER_SIZE).arrayBuffer());
  const startsWith = (signature: number[], offset = 0) => signature.every((byte, i) => head[offset + i] === byte);

  if (startsWith([0x89, 0x50, 0x4e, 0x47]) && head.length === PNG_HEADER_SIZE) {
    return new Blob([head, pngDensityChunk(dpi), blob.slice(PNG_HEADER_SIZE)], { type: blob.type });
  }
  if (startsWith([0xff, 0xd8, 0xff, 0xe0]) && startsWith([0x4a, 0x46, 0x49, 0x46], 6)) {
    const density = Math.min(0xffff, Math.round(dpi));
    head[13] = 1; // 单位：英寸
    head[14] = head[16] = density >> 8;
    head[15] = head[17] = density & 0xff;
    return new Blob([head, blob.slice(head.length)], { type: blob.type });
  }
  return blob;
}
