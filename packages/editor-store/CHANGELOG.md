# @ydesign/editor-store

## 0.2.1

### Patch Changes

- Migrate `@ydesign/react-editor` to built-in shadcn UI primitives and semantic CSS variables; remove `@ydesign/ui-react` and `@ydesign/ui-tokens` from the package graph. Add built-in theme system (`ThemeSwitcher`, 11 presets). Fix image crop state not resetting when switching pages in multi-page mode.
- Updated dependencies
  - @ydesign/core@0.4.1

## 0.2.0

### Minor Changes

- Add multi-page editor support:
  - core: SceneHandler page switch / thumbnail; history init emits UI status
  - editor-store: pages APIs, DesignDocument load/export, draft thumbnails
  - react-editor: Pages timeline UI and history button sync on page change

### Patch Changes

- Updated dependencies
  - @ydesign/core@0.4.0

## 0.1.0

### Minor Changes

- fa226e9: Phase 2.2：发布 `@ydesign/ui-tokens`、`@ydesign/ui-react`、`@ydesign/editor-store`（npm 首发 0.1.0）；`@ydesign/react-editor` 迁移至 `@ydesign/ui-react`，移除 antd peerDependency。

  ### Added
  - **@ydesign/ui-tokens**：CSS variables 主题系统（`@ydesign/ui-tokens/style.css`）。
  - **@ydesign/ui-react**：基于 Ark UI 的无头组件库（Button、Modal、ColorPicker、Upload 等）。
  - **@ydesign/editor-store**：框架无关的 MobX-State-Tree Store，供 react-editor / vue-editor 共享。

  ### Changed
  - **@ydesign/react-editor**：Phase 2.2 全量 UI 迁移（antd → ui-react）；移除 `antd` peerDependency；新增 ColorPicker；工具栏 / 侧栏 / 顶栏组件同步更新。
