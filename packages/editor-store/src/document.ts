/**
 * 多页设计文档：对外 JSON ↔ Store 内存 ↔ Fabric ITemplate 的转换层。
 *
 * 流程概览：
 *   loadJSON  → parseDocumentInput → templateFromPageRecord → pages[].data → importFromJSON
 *   切页/保存 → exportToJSON → pages[].data → pageRecordForExport → toDocumentJSON
 *
 * 详见 docs/architecture/multi-page-scenes.md
 */
import type { ITemplate } from '@ydesign/core';
import { generateObjectId } from '@ydesign/core';

/** 对外 JSON 中的一页（持久化 / 下载用；核心导出不含 thumbnail、name） */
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
  /** UI 缓存：dataURL 或远程 URL；`toDocumentJSON` 会省略，`toDraftJSON` / API 可读可写 */
  thumbnail?: string;
  /** 兼容旧单页模板 / 线上接口的缩略图字段别名 */
  thumb?: string;
}

/** 对外多页文档根结构（不含 schemaVersion / audios） */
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

/** Store 内存中的一页：data 是 Fabric 可 import 的真相，thumbnail 可丢可重算 */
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

/** 深拷贝：切页/import 会 mutate objects，多页必须隔离引用 */
export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

/** 生成页面 id（两段 nanoid，降低碰撞） */
export function createPageId(): string {
  return `${generateObjectId()}-${generateObjectId()}`;
}

/** 是否为带 pages[] 的多页文档 */
export function isDesignDocument(data: unknown): data is DesignDocument {
  if (!data || typeof data !== 'object') return false;
  const doc = data as Record<string, unknown>;
  return Array.isArray(doc.pages) && doc.pages.length > 0 && typeof doc.width === 'number';
}

/** 是否为旧版 ydesign-document + scenes 信封 */
export function isLegacyYdesignDocument(data: unknown): data is LegacyYdesignDocument {
  if (!data || typeof data !== 'object') return false;
  const doc = data as Record<string, unknown>;
  return doc.kind === YDESIGN_DOCUMENT_KIND && Array.isArray(doc.scenes);
}

/** 规范化 MST 页快照字段 */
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

/** 空白页缺少 objects 时，补一个锁定的 workarea rect */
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

/**
 * 对外 PageRecord → Fabric 可 import 的 ITemplate。
 * 始终 deepClone，避免与 store / 磁盘 JSON 共享引用。
 */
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

/**
 * 内存 PageSnapshot → 对外 PageRecord（含 UI 字段 thumbnail / name）。
 * 从 data.objects 里的 workarea 回填 width / height / background。
 */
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

/** 下载 / 持久化：去掉 thumbnail、name 等仅 UI 字段 */
export function pageRecordForExport(page: PageSnapshot): PageRecord {
  const { thumbnail: _t, name: _n, ...rest } = pageRecordFromSnapshot(page);
  return rest;
}

/** 读取页缩略图：兼容 `thumbnail` 与旧字段 `thumb`（远程 URL / base64 均可） */
export function resolvePageThumbnail(page: Pick<PageRecord, 'thumbnail' | 'thumb'>): string {
  return page.thumbnail || page.thumb || '';
}

/** 单页 ITemplate 上的缩略图字段（如 old.data.json 根级 `thumb`） */
export function resolveTemplateThumbnail(template: Record<string, unknown>): string {
  const thumb = template.thumb ?? template.thumbnail;
  return typeof thumb === 'string' ? thumb : '';
}

/** 旧 scenes 条目 → 新 PageSnapshot */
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

/**
 * 统一解析 loadJSON 入参：
 * - DesignDocument（pages[]）
 * - 旧 ydesign-document + scenes
 * - 仅有 pages 数组的宽松对象
 * - 单页 ITemplate（objects[]）
 */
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
