/**
 * Re-export shim — store 实现已迁移至 @ydesign/editor-store（framework-agnostic）。
 *
 * 保留此文件让 react-editor 内部 `from '@/model/store'` 与外部 `react-editor/model/store`
 * 子路径导入继续工作；新代码请直接 `from '@ydesign/editor-store'`。
 */
export * from '@ydesign/editor-store/store';
export { default } from '@ydesign/editor-store/store';
