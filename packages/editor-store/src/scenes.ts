import type { ITemplate } from '@ydesign/core';

export const YDESIGN_DOCUMENT_KIND = 'ydesign-document' as const;
export const YDESIGN_DOCUMENT_VERSION = '1.0' as const;

export interface SceneSnapshot {
  id: string;
  name: string;
  width: number;
  height: number;
  thumbnail?: string;
  data: ITemplate | null;
}

export interface YdesignDocument {
  version: typeof YDESIGN_DOCUMENT_VERSION;
  kind: typeof YDESIGN_DOCUMENT_KIND;
  activeSceneId: string;
  scenes: SceneSnapshot[];
  fonts?: unknown[];
}

export function isYdesignDocument(data: unknown): data is YdesignDocument {
  if (!data || typeof data !== 'object') return false;
  const doc = data as Record<string, unknown>;
  return doc.kind === YDESIGN_DOCUMENT_KIND && Array.isArray(doc.scenes);
}

export function normalizeSceneSnapshot(scene: SceneSnapshot): SceneSnapshot {
  return {
    id: String(scene.id),
    name: scene.name || 'Page',
    width: scene.width,
    height: scene.height,
    thumbnail: scene.thumbnail || '',
    data: scene.data,
  };
}
