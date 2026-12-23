import { deepClone } from '../document/document';
import {
  SCHEMA_VERSION,
  UnsupportedSchemaVersionError,
  type EditorDocument,
} from './schema';

const SUPPORTED_MAJOR = 2;

function isEditorDocument(input: unknown): input is EditorDocument {
  if (!input || typeof input !== 'object') return false;
  const raw = input as Record<string, unknown>;
  return typeof raw.schemaVersion === 'string' && Array.isArray(raw.pages);
}

function assertSupportedVersion(version: string) {
  const major = Number.parseInt(version.split('.')[0] ?? '', 10);
  if (Number.isNaN(major) || major !== SUPPORTED_MAJOR) {
    throw new UnsupportedSchemaVersionError(version);
  }
}

/**
 * 读取 v2 文档。只接受 `schemaVersion` 主版本为 2 的 JSON。
 * 不修改原入参；未知字段原样保留。
 */
export function importDocument(input: unknown): { document: EditorDocument; activePageId: string } {
  const raw = typeof input === 'string' ? JSON.parse(input) : input;
  if (!isEditorDocument(raw)) {
    throw new Error('Unrecognized document input format');
  }
  assertSupportedVersion(raw.schemaVersion);
  const cloned = deepClone(raw);
  if (!Array.isArray(cloned.pages) || cloned.pages.length === 0) {
    throw new Error('Document must contain at least one page');
  }
  if (!cloned.schemaVersion) cloned.schemaVersion = SCHEMA_VERSION;
  if (!Array.isArray(cloned.fonts)) cloned.fonts = [];
  return {
    document: cloned,
    activePageId: cloned.pages[0]?.id ?? '',
  };
}
