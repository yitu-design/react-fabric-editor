// 类型、常量与 Fabric 重导出
export * from './common';

// 核心
export * from './editor';

// 工具
export * from './utils/parser';
export { generateObjectId } from './utils/id';

// 设计文档（无 MobX）。React / 以后的 Vue 编辑器共用同一份 JSON 和撤销算法。
export * from './document/document';
export * from './document/history';
export * from './fonts/load';
export { getJSONFontFamily } from './fonts/json';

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

// v2 默认 FabricRenderer、Fabric 插件适配器与 19 个 Fabric Handler 插件（无头入口请使用 @ydesign/core/headless）
export { FabricRenderer, type FabricRendererOptions } from './renderer/fabric/fabric-renderer';
export { defineFabricPlugin, type FabricPluginDefinition } from './renderer/fabric/fabric-plugin';
export * from './plugins/fabric/handlers';
export { createDrawPlugin } from './plugins/fabric/draw';
export { createShapeControlsPlugin } from './plugins/fabric/shape-controls';
