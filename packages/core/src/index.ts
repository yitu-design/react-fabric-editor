/**
 * @ydesign/core
 *
 * 设计编辑器内核的默认入口：无头内核 + Fabric 渲染器 + Fabric 插件。
 * 无 DOM、无 Fabric 的场景请使用 `@ydesign/core/headless`。
 * 旧版 `Editor + Handlers` 仍可通过 `@ydesign/core/legacy` 使用，新项目不要依赖它。
 */

export * from './headless';
export { FabricRenderer, type FabricRendererOptions } from './renderer/fabric/fabric-renderer';
export { defineFabricPlugin, type FabricPluginDefinition } from './renderer/fabric/fabric-plugin';
export {
  createCustomPlugin,
  createGuidelinesPlugin,
  createImageCropPlugin,
  createInpaintPlugin,
  createResizePlugin,
  createRulerPlugin,
  createWorkareaPlugin,
} from './plugins/fabric/handlers';
export { createDrawPlugin } from './plugins/fabric/draw';
export { createShapeControlsPlugin } from './plugins/fabric/shape-controls';
export { createFabricFilters, KNOWN_IMAGE_FILTERS, type KnownImageFilterType } from './renderer/fabric/image-filters';
export type { InpaintMode } from './handlers/InpaintHandler';
