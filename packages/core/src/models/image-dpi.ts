/**
 * 把 DPI 写入图片文件的元数据，使印刷与排版软件按正确的物理尺寸打开。
 * PNG 写入 pHYs 块，JPEG 修改 JFIF 头；其他格式或无法识别的内容原样返回。
 */
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** PNG 签名（8 字节）+ IHDR 块（25 字节），pHYs 必须位于图像数据之前 */
const PNG_HEADER_SIZE = 33;

function pngDensityChunk(dpi: number): Uint8Array<ArrayBuffer> {
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  const pixelsPerMeter = Math.round(dpi / 0.0254);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // pHYs
  view.setUint32(8, pixelsPerMeter);
  view.setUint32(12, pixelsPerMeter);
  chunk[16] = 1; // 单位：米
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  return chunk;
}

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
