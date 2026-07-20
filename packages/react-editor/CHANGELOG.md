# Changelog

## 0.7.0

### Minor Changes

- Migrate `@ydesign/react-editor` to built-in shadcn UI primitives and semantic CSS variables; remove `@ydesign/ui-react` and `@ydesign/ui-tokens` from the package graph. Add built-in theme system (`ThemeSwitcher`, 11 presets). Fix image crop state not resetting when switching pages in multi-page mode.

### Patch Changes

- Updated dependencies
  - @ydesign/core@0.4.1
  - @ydesign/editor-store@0.2.1

## 0.6.0

### Minor Changes

- Add multi-page editor support:
  - core: SceneHandler page switch / thumbnail; history init emits UI status
  - editor-store: pages APIs, DesignDocument load/export, draft thumbnails
  - react-editor: Pages timeline UI and history button sync on page change

### Patch Changes

- Updated dependencies
  - @ydesign/core@0.4.0
  - @ydesign/editor-store@0.2.0

## 0.5.0

### Minor Changes

- d2f5c4c: BREAKING: 将 project、topbar、业务 API、证件照/消除笔面板迁出 SDK，仅保留画布 UI 骨架。移除 `/project`、`/topbar` 子路径及 `setBaseURL`/`setAPI`；Download 简化为 PNG；默认上传改为本地 blob URL。新增 `Section.nonClosable` 与 `unstable_registerToolbarComponent`。

## 0.4.2

### Patch Changes

- 77cfaaa: fix: 暗色模式实心主色按钮前景自动反色；Input.Search 支持 allowClear；ResizeHandler 销毁时正确清理 ResizeObserver 与节流回调；react-editor Project 中 MobX 状态变更统一包裹 runInAction
- Updated dependencies [77cfaaa]
  - @ydesign/ui-tokens@0.1.1
  - @ydesign/ui-react@0.1.2
  - @ydesign/core@0.3.1

## 0.4.1

### Patch Changes

- fix nested Popover z-index in overflow toolbar; ColorPicker supports placement
- Updated dependencies
  - @ydesign/ui-react@0.1.1

## 0.4.0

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
  - @ydesign/ui-react@0.1.0
  - @ydesign/editor-store@0.1.0

`@ydesign/react-editor` 的全部公开变更记录。

格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

> 完整跨包汇总见 [Ydesign · 更新日志](https://ydesign.com/changelog)。

## [Unreleased]

## [0.3.1] - 2026-06-22

### Changed

- 依赖：`@ydesign/core` 升级到 `^0.3.0`，吸收智能参考线两阶段触发、`fabric ^6.9.1` 等改进
- `idphoto-panel.tsx`：将内部 `nanoid()` 调用改为 `generateObjectId()`，对齐 `@ydesign/core@0.3.0` 的导出变化（参考 [核心 CHANGELOG](../core/CHANGELOG.md#030---2026-06-22)）

### Notes

- 公开 API 无变化；从 `0.3.0` 升级仅需 `pnpm up @ydesign/react-editor`
- 升级后参考线行为由"达到阈值即吸附"改为"先提示再吸附"——可在业务层通过 `store.editor?.guidelinesHandler.setConfig({ showThreshold, snapThreshold })` 自定义阈值

## [0.3.0] - 2026-06-09

### Changed

- **构建工具迁移**：`tsc + rollup` → **Vite**（多入口 ESM 产物 + UMD bundle 单文件）
- 产物结构调整：`@ydesign/react-editor/bundle` 提供 CDN 适用的 UMD 单文件，`window.YDesignEditor` 暴露完整能力
- 依赖收敛：将原 dependencies 中可内联的 `react-sortablejs` 等转入 bundle 内联，减小 ESM 产物体积

### Added

- CDN 演示示例（无打包器场景）

### Refactored

- 重组 package.json `exports` 字段，更明确的多子路径导入：`/toolbar`、`/side-panel`、`/topbar`、`/canvas/*`、`/model/*`、`/hooks/*`、`/utils/*`、`/config`、`/project`

## [0.2.9] - 2026-05

### Added

- **`<RulerButton />`**：画布右下角的标尺与参考线开关，包含 antd Dropdown 菜单（"显示标尺 / 清除参考线"），开关状态记忆在 `localStorage`
- 翻译键：新增 `toolbar.ruler` / `toolbar.rulerShow` / `toolbar.rulerClear`
- demo 应用同步集成 `<RulerButton />`

## [0.2.8] - 2026-04

### Added

- 消除笔（Inpaint）面板支持**橡皮擦**模式，可在画布上擦除已涂抹的 mask 区域
- 消除笔面板新增**撤销 / 重做**按钮，按状态自动启用 / 禁用
- 集成 `@ydesign/core@0.2.0` 的消除笔扩展能力（橡皮擦、撤销 / 重做事件）

### Changed

- 圈选模式下拖动时只显示虚线轨迹，松开鼠标后才自动闭合填充，体验对齐 Photoshop / Figma
- 进入消除笔模式时自动暂停项目自动保存（避免 mask 被误存）；退出时恢复
- 侧边面板在移动端的布局与展开逻辑

### Fixed

- 图片手动调整位置后 `objects` 快照未同步的问题

## [0.2.7] - 2026-03

### Added

- 模板加载到画布时推入历史栈，支持"加载后撤销"

## [0.2.6]

### Changed

- 内部稳定性修复与小幅优化

## [0.2.5]

### Added

- `createStore` 新增 `debug` 选项，打开可看到详细的事件日志

## [0.2.4]

### Fixed

- 某些场景下 `store.objects` 被触发两次更新

## [0.2.3]

### Fixed

- 阴影效果应用逻辑修正

## [0.2.2]

### Added

- 画布背景支持动态切换（`store.backgroundColor` 可设为纯色或渐变对象）

## [0.2.1]

### Changed

- "框架"元素现在可选中

## [0.2.0]

### Changed

- **重命名**：`design` → `scene`（内部模型层）
- `SceneHandler` 提供模板导入 / 导出的统一入口

## [0.1.x] - 早期版本

### Added

- **侧边面板**：模板、文字、图片、形状、上传、背景、图层、尺寸、证件照、AI 消除笔，共 10 类
- **工具栏**：根据选中元素类型动态切换（`textbox` / `image` / `path` / 多选 / 裁剪态 等）
- **顶部栏**：文件创建、画布尺寸调节、主题切换
- **`<Workspace />`**：承载 Fabric canvas，提供缩放控件、快捷键、右键菜单
- **MST Store**：统一管理 `width` / `height` / `scale` / `selectedElementsIds` / `fonts` / `editor` 等状态
- **多语言**：`setTranslations` / `getTranslations` / `translate` / `t`
- **后端对接**：`setBaseURL` / `setAPI` 可替换内置接口实现
- **自定义上传**：`setUploadFunc`
- **字体管理**：`addGlobalFont` / `removeGlobalFont` / `replaceGlobalFonts` / `setGoogleFontsVariants`

[Unreleased]: https://github.com/liaojunhao/react-fabric-editor/compare/react-editor-v0.3.1...HEAD
[0.3.1]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.3.1
[0.3.0]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.3.0
[0.2.9]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.9
[0.2.8]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.8
[0.2.7]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.7
[0.2.6]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.6
[0.2.5]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.5
[0.2.4]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.4
[0.2.3]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.3
[0.2.2]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.2
[0.2.1]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.1
[0.2.0]: https://github.com/liaojunhao/react-fabric-editor/releases/tag/react-editor-v0.2.0
[0.1.x]: https://github.com/liaojunhao/react-fabric-editor/releases
