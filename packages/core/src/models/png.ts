/**
 * PNG 数据块与流式编码。逐批写入像素、边写边压缩，图片再大也不需要整张放进内存。
 */
const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let i = 0; i < 8; i += 1) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  return c;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const chunk = new Uint8Array(data.length + 12);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i += 1) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  view.setUint32(data.length + 8, crc32(chunk.subarray(4, data.length + 8)));
  return chunk;
}

/** 物理像素密度（pHYs），单位为像素 / 米 */
export function pngDensityChunk(dpi: number): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(9);
  const view = new DataView(data.buffer);
  const pixelsPerMeter = Math.round(dpi / 0.0254);
  view.setUint32(0, pixelsPerMeter);
  view.setUint32(4, pixelsPerMeter);
  data[8] = 1;
  return pngChunk('pHYs', data);
}

const SIGNATURE = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const IDAT_SIZE = 1 << 20;

/** 8 位 RGBA PNG 编码器：按从上到下的顺序多次 `writeRows`，最后 `finish` */
export class PngWriter {
  private readonly parts: BlobPart[];
  private readonly stream: CompressionStream;
  private readonly writer: WritableStreamDefaultWriter<BufferSource>;
  private readonly draining: Promise<void>;
  private readonly stride: number;
  private readonly height: number;
  private previousRow: Uint8Array;
  private rows = 0;

  constructor(width: number, height: number, dpi?: number) {
    if (typeof CompressionStream === 'undefined') throw new Error('当前浏览器不支持分条导出，请升级浏览器或降低导出尺寸');
    this.stride = width * 4;
    this.height = height;
    this.previousRow = new Uint8Array(this.stride);

    const header = new Uint8Array(13);
    const view = new DataView(header.buffer);
    view.setUint32(0, width);
    view.setUint32(4, height);
    header[8] = 8; // 位深
    header[9] = 6; // RGBA
    this.parts = [SIGNATURE, pngChunk('IHDR', header)];
    if (dpi) this.parts.push(pngDensityChunk(dpi));

    this.stream = new CompressionStream('deflate');
    this.writer = this.stream.writable.getWriter();
    this.draining = this.drain();
    // 错误由 writeRows / finish 抛出，这里避免未处理的 rejection
    this.draining.catch(() => {});
  }

  /** `pixels` 为整行的 RGBA 数据，长度必须是行宽的整数倍 */
  public async writeRows(pixels: Uint8Array | Uint8ClampedArray): Promise<void> {
    const { stride } = this;
    const count = pixels.length / stride;
    if (!Number.isInteger(count) || this.rows + count > this.height) throw new Error('PngWriter: invalid row data');
    const filtered = new Uint8Array(count * (stride + 1));
    const up = new Uint8Array(stride);

    for (let y = 0; y < count; y += 1) {
      const start = y * stride;
      const target = y * (stride + 1);
      const previous = y > 0 ? pixels : this.previousRow;
      const above = y > 0 ? start - stride : 0;
      // 在 Sub（与左侧相减）和 Up（与上方相减）中选差值更小的一种，压缩率更高
      let subCost = 0;
      let upCost = 0;
      for (let i = 0; i < stride; i += 1) {
        const value = pixels[start + i];
        const sub = (value - (i >= 4 ? pixels[start + i - 4] : 0)) & 0xff;
        const vertical = (value - previous[above + i]) & 0xff;
        filtered[target + 1 + i] = sub;
        up[i] = vertical;
        subCost += sub < 128 ? sub : 256 - sub;
        upCost += vertical < 128 ? vertical : 256 - vertical;
      }
      filtered[target] = 1;
      if (upCost < subCost) {
        filtered[target] = 2;
        filtered.set(up, target + 1);
      }
    }
    if (count > 0) this.previousRow = new Uint8Array(pixels.subarray(pixels.length - stride));
    this.rows += count;
    await this.writer.write(filtered);
  }

  public async finish(): Promise<Blob> {
    if (this.rows !== this.height) throw new Error(`PngWriter: expected ${this.height} rows, received ${this.rows}`);
    await this.writer.close();
    await this.draining;
    this.parts.push(pngChunk('IEND', new Uint8Array(0)));
    return new Blob(this.parts, { type: 'image/png' });
  }

  /** 放弃编码并释放资源 */
  public async abort(): Promise<void> {
    this.parts.length = 0;
    await this.writer.abort().catch(() => {});
  }

  private async drain(): Promise<void> {
    const reader = this.stream.readable.getReader();
    let pending: Uint8Array[] = [];
    let size = 0;
    const flush = () => {
      if (size === 0) return;
      const data = new Uint8Array(size);
      let offset = 0;
      for (const piece of pending) {
        data.set(piece, offset);
        offset += piece.length;
      }
      // 转成 Blob，浏览器可以把已完成的部分移出内存
      this.parts.push(new Blob([pngChunk('IDAT', data)]));
      pending = [];
      size = 0;
    };
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      pending.push(value);
      size += value.length;
      if (size >= IDAT_SIZE) flush();
    }
    flush();
  }
}
