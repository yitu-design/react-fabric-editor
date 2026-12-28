import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { PngWriter } from '../models/png';

/** 解码 8 位 RGBA PNG（仅 None / Sub / Up 三种过滤器） */
async function decode(blob: Blob) {
  const file = Buffer.from(await blob.arrayBuffer());
  const chunks: Array<[string, Buffer]> = [];
  for (let at = 8; at < file.length; ) {
    const size = file.readUInt32BE(at);
    chunks.push([file.toString('latin1', at + 4, at + 8), file.subarray(at + 8, at + 8 + size)]);
    at += size + 12;
  }
  const header = chunks[0][1];
  const [width, height] = [header.readUInt32BE(0), header.readUInt32BE(4)];
  const raw = inflateSync(Buffer.concat(chunks.filter(([type]) => type === 'IDAT').map(([, data]) => data)));
  const stride = width * 4;
  const pixels = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i += 1) {
      const base = filter === 1 ? (i >= 4 ? pixels[y * stride + i - 4] : 0) : filter === 2 && y > 0 ? pixels[(y - 1) * stride + i] : 0;
      pixels[y * stride + i] = raw[y * (stride + 1) + 1 + i] + base;
    }
  }
  return { width, height, pixels, types: chunks.map(([type]) => type) };
}

describe('PngWriter', () => {
  it('分多批写入后还原出相同像素，批次之间没有错位', async () => {
    const [width, height] = [37, 50];
    const pixels = Uint8Array.from({ length: width * height * 4 }, (_, i) => (i * 7 + ((i / 148) | 0) * 31) & 0xff);
    const writer = new PngWriter(width, height, 300);
    for (let y = 0; y < height; y += 13) await writer.writeRows(pixels.subarray(y * width * 4, Math.min(height, y + 13) * width * 4));
    const result = await decode(await writer.finish());
    expect(result).toMatchObject({ width, height, types: ['IHDR', 'pHYs', 'IDAT', 'IEND'] });
    expect(Buffer.compare(result.pixels, pixels)).toBe(0);
  });

  it('行数不足或数据长度不对时报错', async () => {
    const writer = new PngWriter(2, 2);
    await expect(writer.writeRows(new Uint8Array(7))).rejects.toThrow();
    await writer.writeRows(new Uint8Array(8));
    await expect(writer.finish()).rejects.toThrow('expected 2 rows');
    await writer.abort();
  });
});
