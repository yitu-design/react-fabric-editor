import { readPsd, type Psd } from 'ag-psd';

import { convertLayers, createWorkarea } from './convert-layers';
import { PsdImportError } from './errors';
import { createId } from './id';
import type { DesignDocumentJSON, DesignFont, PsdToJsonOptions } from './types';

function toArrayBuffer(psd: ArrayBuffer | Uint8Array): ArrayBuffer {
  if (psd instanceof ArrayBuffer) return psd;
  const copy = new Uint8Array(psd.byteLength);
  copy.set(psd);
  return copy.buffer;
}

function readDocument(buffer: ArrayBuffer): Psd {
  try {
    return readPsd(buffer, {
      skipCompositeImageData: true,
      skipThumbnail: true,
      useImageData: false,
      logMissingFeatures: false,
    });
  } catch (cause) {
    throw new PsdImportError('Failed to parse PSD file', {
      cause,
      details: { message: cause instanceof Error ? cause.message : String(cause) },
    });
  }
}

/**
 * Convert Photoshop PSD bytes into a Ydesign design document JSON
 * suitable for `store.loadJSON()`.
 */
export async function psdToJson(options: PsdToJsonOptions): Promise<DesignDocumentJSON> {
  if (!options?.psd) {
    throw new PsdImportError('Missing required option: psd');
  }

  const buffer = toArrayBuffer(options.psd);
  if (buffer.byteLength === 0) {
    throw new PsdImportError('PSD buffer is empty');
  }

  const psd = readDocument(buffer);
  const width = Math.max(1, Math.round(psd.width || 0));
  const height = Math.max(1, Math.round(psd.height || 0));

  if (!psd.width || !psd.height) {
    throw new PsdImportError('PSD has invalid dimensions', {
      details: { message: `width=${psd.width}, height=${psd.height}` },
    });
  }

  const fontMap = new Map<string, DesignFont>();
  const layerObjects = convertLayers(psd.children, fontMap);
  const background = '#ffffff';
  const objects = [createWorkarea(background, width, height), ...layerObjects];

  const pageId = createId('page');
  const fonts = Array.from(fontMap.values());

  return {
    width,
    height,
    fonts,
    pages: [
      {
        id: pageId,
        name: options.pageName || 'Page 1',
        objects,
        width,
        height,
        background,
        version: '6.9.1',
      },
    ],
    activePageId: pageId,
    unit: options.unit || 'px',
    dpi: options.dpi ?? 72,
    custom: {
      source: 'psd-import',
      psd: {
        colorMode: psd.colorMode,
        bitsPerChannel: psd.bitsPerChannel,
      },
    },
  };
}
