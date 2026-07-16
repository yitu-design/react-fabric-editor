import type { ITemplate } from '@ydesign/core';
import { generateObjectId } from '@ydesign/core';

/** 多页设计文档（对外 JSON，不含 schemaVersion / audios） */
export interface PageRecord {
  id: string;
  name?: string;
  objects: any[];
  width: number | 'auto';
  height: number | 'auto';
  background?: string | Record<string, unknown>;
  bleed?: number;
  clipPath?: any;
  version?: string;
  /** 仅 UI 缓存，导出 JSON 时会省略 */
  thumbnail?: string;
}

export interface DesignDocument {
  width: number;
  height: number;
  fonts: unknown[];
  pages: PageRecord[];
  activePageId: string;
  unit?: string;
  dpi?: number;
  custom?: unknown;
}

/** 内部 MST 页快照（含 Fabric 可导入的 data） */
export interface PageSnapshot {
  id: string;
  name: string;
  width: number;
  height: number;
  thumbnail?: string;
  data: ITemplate | null;
}

/** @deprecated 旧信封，仍可读 */
export const YDESIGN_DOCUMENT_KIND = 'ydesign-document' as const;
export const YDESIGN_DOCUMENT_VERSION = '1.0' as const;

export interface LegacySceneSnapshot {
  id: string;
  name: string;
  width: number;
  height: number;
  thumbnail?: string;
  data: ITemplate | null;
}

export interface LegacyYdesignDocument {
  version: typeof YDESIGN_DOCUMENT_VERSION;
  kind: typeof YDESIGN_DOCUMENT_KIND;
  activeSceneId: string;
  scenes: LegacySceneSnapshot[];
  fonts?: unknown[];
}

export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export function createPageId(): string {
  return `${generateObjectId()}-${generateObjectId()}`;
}

export function isDesignDocument(data: unknown): data is DesignDocument {
  if (!data || typeof data !== 'object') return false;
  const doc = data as Record<string, unknown>;
  return Array.isArray(doc.pages) && doc.pages.length > 0 && typeof doc.width === 'number';
}

export function isLegacyYdesignDocument(data: unknown): data is LegacyYdesignDocument {
  if (!data || typeof data !== 'object') return false;
  const doc = data as Record<string, unknown>;
  return doc.kind === YDESIGN_DOCUMENT_KIND && Array.isArray(doc.scenes);
}

export function normalizePageSnapshot(snapshot: PageSnapshot): PageSnapshot {
  return {
    id: String(snapshot.id),
    name: snapshot.name || 'Page',
    width: snapshot.width,
    height: snapshot.height,
    thumbnail: snapshot.thumbnail || '',
    data: snapshot.data,
  };
}

function createWorkareaObject(
  background: string | Record<string, unknown> | undefined,
  width: number,
  height: number
) {
  return {
    id: 'workarea',
    name: 'workarea',
    type: 'rect',
    version: '6.9.1',
    originX: 'left',
    originY: 'top',
    left: 0,
    top: 0,
    width,
    height,
    fill: background ?? '#ffffff',
    strokeWidth: 0,
    selectable: false,
    hasControls: false,
    evented: false,
    lockMovementX: true,
    lockMovementY: true,
    lockRotation: true,
    lockScalingX: true,
    lockScalingY: true,
  };
}

/** PageRecord → Fabric 可 import 的 ITemplate（始终返回新对象） */
export function templateFromPageRecord(
  page: PageRecord,
  fallbackWidth: number,
  fallbackHeight: number
): ITemplate {
  const width = typeof page.width === 'number' ? page.width : fallbackWidth;
  const height = typeof page.height === 'number' ? page.height : fallbackHeight;
  const objects = page.objects?.length ? deepClone(page.objects) : [createWorkareaObject(page.background, width, height)];

  const workareaIndex = objects.findIndex((obj: any) => obj.id === 'workarea');
  if (workareaIndex >= 0) {
    objects[workareaIndex] = {
      ...objects[workareaIndex],
      width,
      height,
      ...(page.background !== undefined ? { fill: page.background } : {}),
    };
  } else {
    objects.unshift(createWorkareaObject(page.background, width, height));
  }

  return {
    version: page.version || '6.9.1',
    objects: objects as ITemplate['objects'],
    clipPath: page.clipPath ? deepClone(page.clipPath) : (undefined as any),
  };
}

/** 内部页 + canvas JSON → 对外 PageRecord（含 UI 字段） */
export function pageRecordFromSnapshot(page: PageSnapshot): PageRecord {
  const template = page.data;
  const workarea = (template?.objects as any[] | undefined)?.find(obj => obj.id === 'workarea');

  return {
    id: page.id,
    name: page.name,
    objects: deepClone(template?.objects || []),
    width: workarea?.width ?? page.width,
    height: workarea?.height ?? page.height,
    background: workarea?.fill,
    bleed: 0,
    clipPath: template?.clipPath ? deepClone(template.clipPath) : {},
    version: template?.version,
    thumbnail: page.thumbnail,
  };
}

/** 下载/持久化用：去掉 thumbnail、name 等 UI 字段 */
export function pageRecordForExport(page: PageSnapshot): PageRecord {
  const { thumbnail: _t, name: _n, ...rest } = pageRecordFromSnapshot(page);
  return rest;
}

export function legacySceneToPageSnapshot(scene: LegacySceneSnapshot): PageSnapshot {
  return normalizePageSnapshot({
    id: scene.id,
    name: scene.name,
    width: scene.width,
    height: scene.height,
    thumbnail: scene.thumbnail,
    data: scene.data,
  });
}

/** 统一解析入参：v2 文档 / 旧 scenes 信封 / 单页 ITemplate */
export function parseDocumentInput(data: unknown):
  | { kind: 'document'; doc: DesignDocument }
  | { kind: 'template'; template: ITemplate }
  | null {
  if (!data || typeof data !== 'object') return null;

  if (isDesignDocument(data)) {
    return { kind: 'document', doc: data };
  }

  if (isLegacyYdesignDocument(data)) {
    const legacy = data as LegacyYdesignDocument;
    const doc: DesignDocument = {
      width: legacy.scenes[0]?.width ?? 1080,
      height: legacy.scenes[0]?.height ?? 1080,
      fonts: legacy.fonts ?? [],
      pages: legacy.scenes.map(scene => pageRecordFromSnapshot(legacySceneToPageSnapshot(scene))),
      activePageId: legacy.activeSceneId || legacy.scenes[0]?.id || '',
    };
    return { kind: 'document', doc };
  }

  const raw = data as Record<string, unknown>;
  if (Array.isArray(raw.pages) && raw.pages.length > 0) {
    const doc: DesignDocument = {
      width: Number(raw.width) || 1080,
      height: Number(raw.height) || 1080,
      fonts: (raw.fonts as unknown[]) ?? [],
      pages: raw.pages as PageRecord[],
      activePageId: String(raw.activePageId || (raw.pages as PageRecord[])[0]?.id || ''),
      unit: raw.unit as string | undefined,
      dpi: raw.dpi as number | undefined,
      custom: raw.custom,
    };
    return { kind: 'document', doc };
  }

  if (Array.isArray((data as ITemplate).objects)) {
    return { kind: 'template', template: data as ITemplate };
  }

  return null;
}
