# @ydesign/ui-react

## 0.1.1

### Patch Changes

- fix nested Popover z-index in overflow toolbar; ColorPicker supports placement

## 0.1.0

### Minor Changes

- fa226e9: Phase 2.2：发布 `@ydesign/ui-tokens`、`@ydesign/ui-react`、`@ydesign/editor-store`（npm 首发 0.1.0）；`@ydesign/react-editor` 迁移至 `@ydesign/ui-react`，移除 antd peerDependency。

  ### Added
  - **@ydesign/ui-tokens**：CSS variables 主题系统（`@ydesign/ui-tokens/style.css`）。
  - **@ydesign/ui-react**：基于 Ark UI 的无头组件库（Button、Modal、ColorPicker、Upload 等）。
  - **@ydesign/editor-store**：框架无关的 MobX-State-Tree Store，供 react-editor / vue-editor 共享。

  ### Changed
  - **@ydesign/react-editor**：Phase 2.2 全量 UI 迁移（antd → ui-react）；移除 `antd` peerDependency；新增 ColorPicker；工具栏 / 侧栏 / 顶栏组件同步更新。

### Patch Changes

- Updated dependencies [fa226e9]
  - @ydesign/ui-tokens@0.1.0
