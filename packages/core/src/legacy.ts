// 旧版 Editor + Handlers 入口。新项目请使用 `@ydesign/core` 与 `@ydesign/core/headless`。
export * from './common';
export * from './editor';
export * from './utils/parser';
export { generateObjectId } from './utils/id';
export * from './document/document';
export * from './document/history';
export * from './fonts/load';
export { getJSONFontFamily } from './fonts/json';
export type { HotkeyBinding } from './handlers/HotkeyHandler';
export type { ImageStrokeOptions } from './handlers/ImageStrokeHandler';
export type { InpaintMode } from './handlers/InpaintHandler';
export type { RulerHandlerOptions } from './handlers/RulerHandler';
export type {
  ExportFeasibility,
  ExportOptions,
} from './handlers/RendererHandler';
export { DEFAULT_EXPORT_MAX_SIDE } from './handlers/RendererHandler';
export { FabricRenderer, type FabricRendererOptions } from './renderer/fabric/fabric-renderer';
export { defineFabricPlugin, type FabricPluginDefinition } from './renderer/fabric/fabric-plugin';
export * from './plugins/fabric/handlers';
export { createDrawPlugin } from './plugins/fabric/draw';
export { createShapeControlsPlugin } from './plugins/fabric/shape-controls';
