// 类型、常量与 Fabric 重导出
export * from './common';

// 核心
export * from './editor';

// 工具
export * from './utils/parser';
export { generateObjectId } from './utils/id';

// Handler 相关类型
export type { HotkeyBinding } from './handlers/HotkeyHandler';
export type { ImageStrokeOptions } from './handlers/ImageStrokeHandler';
export type { InpaintMode } from './handlers/InpaintHandler';
export type { RulerHandlerOptions } from './handlers/RulerHandler';
export type {
  ExportFeasibility,
  ExportOptions,
} from './handlers/RendererHandler';
export { DEFAULT_EXPORT_MAX_SIDE } from './handlers/RendererHandler';
