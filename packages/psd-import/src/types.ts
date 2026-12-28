/** Types for PSD → Ydesign schemaVersion 2 document. */

import type { DesignDocument, DesignElement, DesignPage, FontResource } from '@ydesign/schema';

export type PsdBytes = ArrayBuffer | Uint8Array;

export interface PsdToJsonOptions {
  /** Raw PSD bytes */
  psd: PsdBytes;
  /** Imported page name */
  pageName?: string;
  /** Written into the design document (default 72) */
  dpi?: number;
  /** Written into the design document (default `'px'`) */
  unit?: string;
}

export type { DesignDocument, DesignElement, DesignPage, FontResource };

/** @deprecated Use `DesignDocument`. Kept so existing imports keep compiling. */
export type DesignDocumentJSON = DesignDocument;
/** @deprecated Use `DesignPage`. */
export type DesignPageRecord = DesignPage;
/** @deprecated Use `FontResource`. */
export type DesignFont = FontResource;

export interface ImportFailedDetails {
  format: 'psd';
  message?: string;
}
