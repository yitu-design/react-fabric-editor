import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseDesign } from '@ydesign/schema';
import { importDocument } from '@ydesign/core/headless';

import { buildMinimalPsd } from '../tests/minimal-psd';
import { isPsdImportError, PsdImportError, psdToJson } from './index';

describe('psdToJson', () => {
  it('converts a minimal PSD into a schemaVersion 2 document', async () => {
    const doc = await psdToJson({
      psd: buildMinimalPsd(),
      pageName: 'From PSD',
      unit: 'px',
      dpi: 72,
    });

    if (process.env.DUMP === '1') {
      const pretty = JSON.stringify(doc, null, 2);
      // eslint-disable-next-line no-console
      console.log('\n—— psdToJson output ——\n' + pretty + '\n');
      writeFileSync(new URL('../tmp-sample-output.json', import.meta.url), pretty);
    }

    expect(doc.schemaVersion).toBe('2.1.0');
    expect(doc.unit).toBe('px');
    expect(doc.dpi).toBe(72);
    expect(doc.custom).toMatchObject({ source: 'psd-import' });
    expect(doc).not.toHaveProperty('activePageId');
    expect(doc).not.toHaveProperty('width');

    expect(doc.pages).toHaveLength(1);
    expect(doc.pages[0].name).toBe('From PSD');
    expect(doc.pages[0].width).toBe(200);
    expect(doc.pages[0].height).toBe(100);
    expect(doc.pages[0].background).toBe('#ffffff');
    expect(doc.pages[0]).not.toHaveProperty('objects');

    const text = doc.pages[0].children.find(element => element.type === 'text');
    expect(text).toMatchObject({
      type: 'text',
      name: 'Title',
      text: 'Hello Ydesign',
      fontFamily: 'ArialMT',
      fontSize: 24,
      x: 10,
      y: 20,
      rotation: 0,
    });
    expect(text).not.toHaveProperty('left');
    expect(text).not.toHaveProperty('angle');

    expect(parseDesign(doc, { mode: 'canonical' }).schemaVersion).toBe('2.1.0');
    const loaded = importDocument(doc);
    expect(loaded.document.schemaVersion).toBe('2.1.0');
    expect(loaded.document.pages[0].children[0]).toMatchObject({ type: 'text', text: 'Hello Ydesign' });
    expect(doc.fonts).toEqual(expect.arrayContaining([expect.objectContaining({ fontFamily: 'ArialMT' })]));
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
