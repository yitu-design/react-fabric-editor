import { readPsd, type Psd } from 'ag-psd';
import { SCHEMA_VERSION, parseDesign, type DesignDocument, type FontResource } from '@ydesign/schema';

import { convertLayers } from './convert-layers.js';
import { PsdImportError } from './errors.js';
import { createId } from './id.js';
import type { PsdToJsonOptions } from './types.js';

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
 * Convert Photoshop PSD bytes into a Ydesign schemaVersion 2 document.
 */
export async function psdToJson(options: PsdToJsonOptions): Promise<DesignDocument> {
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

  const fontMap = new Map<string, FontResource>();
  const children = convertLayers(psd.children, fontMap);
  const pageId = createId('page');

  const document: DesignDocument = {
    schemaVersion: SCHEMA_VERSION,
    pages: [
      {
        id: pageId,
        name: options.pageName || 'Page 1',
        width,
        height,
        background: '#ffffff',
        children,
      },
    ],
    fonts: Array.from(fontMap.values()),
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

  return parseDesign(document, { mode: 'canonical' });
}
