import { writePsd } from 'ag-psd';
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { isPsdImportError, PsdImportError, psdToJson } from './index';

/**
 * 用 ag-psd 现场写一份极小 PSD，不提交二进制 fixture。
 * 只含文字层：不依赖 node-canvas，CI 也能跑。
 */
function buildMinimalPsd(): ArrayBuffer {
  return writePsd({
    width: 200,
    height: 100,
    children: [
      {
        name: 'Title',
        left: 10,
        top: 20,
        right: 160,
        bottom: 60,
        text: {
          text: 'Hello Ydesign',
          style: {
            font: { name: 'ArialMT' },
            fontSize: 24,
            fillColor: { r: 0, g: 0, b: 0 },
          },
        },
      },
    ],
  });
}

describe('psdToJson', () => {
  it('converts a minimal PSD into DesignDocumentJSON', async () => {
    const doc = await psdToJson({
      psd: buildMinimalPsd(),
      pageName: 'From PSD',
      unit: 'px',
      dpi: 72,
    });

    // DUMP=1 pnpm test  → 把完整 JSON 打到终端，并写到包根目录
    if (process.env.DUMP === '1') {
      const pretty = JSON.stringify(doc, null, 2);
      // eslint-disable-next-line no-console
      console.log('\n—— psdToJson output ——\n' + pretty + '\n');
      writeFileSync(new URL('../tmp-sample-output.json', import.meta.url), pretty);
    }

    expect(doc.width).toBe(200);
    expect(doc.height).toBe(100);
    expect(doc.unit).toBe('px');
    expect(doc.dpi).toBe(72);
    expect(doc.custom).toMatchObject({ source: 'psd-import' });

    expect(doc.pages).toHaveLength(1);
    expect(doc.pages[0].name).toBe('From PSD');
    expect(doc.activePageId).toBe(doc.pages[0].id);

    const objects = doc.pages[0].objects;
    expect(objects[0]).toMatchObject({
      id: 'workarea',
      type: 'rect',
      width: 200,
      height: 100,
    });

    const text = objects.find(o => o.type === 'textbox');
    expect(text).toMatchObject({
      name: 'Title',
      text: 'Hello Ydesign',
      fontFamily: 'ArialMT',
      fontSize: 24,
    });
  });

  it('throws PsdImportError when psd is missing', async () => {
    await expect(psdToJson({} as any)).rejects.toBeInstanceOf(PsdImportError);
  });

  it('throws PsdImportError when buffer is empty', async () => {
    await expect(psdToJson({ psd: new ArrayBuffer(0) })).rejects.toSatisfy(
      (err: unknown) => isPsdImportError(err) && (err as Error).message.includes('empty')
    );
  });

  it('throws PsdImportError for invalid bytes', async () => {
    const junk = new TextEncoder().encode('not-a-psd').buffer;
    await expect(psdToJson({ psd: junk })).rejects.toBeInstanceOf(PsdImportError);
  });
});
