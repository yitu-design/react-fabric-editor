/** Types for PSD → Ydesign design JSON. Aligns with @ydesign/editor-store DesignDocument. */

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

/** One page in the exported design document */
export interface DesignPageRecord {
  id: string;
  name?: string;
  objects: FabricObjectJSON[];
  width: number;
  height: number;
  background?: string | Record<string, unknown>;
  version?: string;
}

/** Multi-page design document consumed by `store.loadJSON` */
export interface DesignDocumentJSON {
  width: number;
  height: number;
  fonts: DesignFont[];
  pages: DesignPageRecord[];
  activePageId: string;
  unit?: string;
  dpi?: number;
  custom?: unknown;
}

export interface DesignFont {
  fontFamily: string;
  url?: string;
}

/** Minimal Fabric object JSON we emit (textbox / image / rect / …) */
export interface FabricObjectJSON {
  id: string;
  name?: string;
  type: string;
  version?: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  scaleX?: number;
  scaleY?: number;
  angle?: number;
  opacity?: number;
  visible?: boolean;
  originX?: string;
  originY?: string;
  fill?: string | Record<string, unknown>;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string | number;
  fontStyle?: string;
  underline?: boolean;
  linethrough?: boolean;
  textAlign?: string;
  lineHeight?: number;
  charSpacing?: number;
  src?: string;
  crossOrigin?: string;
  selectable?: boolean;
  evented?: boolean;
  lockMovementX?: boolean;
  lockMovementY?: boolean;
  lockRotation?: boolean;
  lockScalingX?: boolean;
  lockScalingY?: boolean;
  hasControls?: boolean;
  [key: string]: unknown;
}

export interface ImportFailedDetails {
  format: 'psd';
  message?: string;
}
