# @ydesign/editor-store

## 0.3.0

### 次要变更

- ddcfe6d: 多页能力增强：统一文档+画布撤销时间线；`loadJSON` 支持 replace / append / replace-page；切页与 append 时缩略图防竞态；新增 `saveAsImages` 多页图片导出（jszip 打包 ZIP，修复逐页导出内容错误）。

### 补丁变更

- 更新依赖 [ddcfe6d]
  - @ydesign/core@0.4.2

## 0.2.1

### 补丁变更

- `@ydesign/react-editor` 迁移至内置 shadcn UI 基元与语义化 CSS 变量；从依赖图中移除 `@ydesign/ui-react` 与 `@ydesign/ui-tokens`。新增内置主题系统（`ThemeSwitcher`，11 套预设）。修复多页模式下切换页面时图片裁剪状态未重置的问题。
- 更新依赖
  - @ydesign/core@0.4.1

## 0.2.0

### 次要变更

- 新增多页编辑器支持：
  - core：SceneHandler 页面切换 / 缩略图；历史初始化时发出 UI 状态事件
  - editor-store：pages API、DesignDocument 加载/导出、草稿缩略图
  - react-editor：Pages 时间轴 UI 与切页时撤销/重做按钮同步

### 补丁变更

- 更新依赖
  - @ydesign/core@0.4.0

## 0.1.0

### 次要变更

- fa226e9: Phase 2.2：发布 `@ydesign/ui-tokens`、`@ydesign/ui-react`、`@ydesign/editor-store`（npm 首发 0.1.0）；`@ydesign/react-editor` 迁移至 `@ydesign/ui-react`，移除 antd peerDependency。

  ### 新增
  - **@ydesign/ui-tokens**：CSS variables 主题系统（`@ydesign/ui-tokens/style.css`）。
  - **@ydesign/ui-react**：基于 Ark UI 的无头组件库（Button、Modal、ColorPicker、Upload 等）。
  - **@ydesign/editor-store**：框架无关的 MobX-State-Tree Store，供 react-editor / vue-editor 共享。

  ### 变更
  - **@ydesign/react-editor**：Phase 2.2 全量 UI 迁移（antd → ui-react）；移除 `antd` peerDependency；新增 ColorPicker；工具栏 / 侧栏 / 顶栏组件同步更新。
