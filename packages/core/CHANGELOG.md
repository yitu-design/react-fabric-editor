# 更新日志

## 1.0.1

### Patch Changes

- 锁定元素不再参与全选与框选多选；单击仍可选中。
- 锁定后隐藏缩放/旋转手柄，保留选中描边。
- 公开导出 `resizeFromTopLeft`，供 UI 精确改宽高时保持左上角。

## 1.0.0

### Major Changes

- 67a4604: `@ydesign/core` 公开入口改为 v2：`createEditor`、文档、命令、`FabricRenderer` 与 Fabric 插件。旧 `Editor + Handlers` 已删除。存储只接受 schema 2.x，旧 Fabric JSON 兼容层已删除。图片滤镜全集和消除笔命令写入文档。矩形和图形支持描边位置。图片描边只接受纯色：无蒙版使用 Fabric 原生矩形描边，有蒙版沿轮廓居中描边，不提供圆角。
- 259096a: 收紧公开入口。`@ydesign/core` 删除 `/legacy`、旧 Handler 包装插件和内部计算函数的导出，Fabric 插件工厂不再接受 `config` 参数。`@ydesign/react-editor` 的子路径改为逐个列出，删除 `/style.css`、`/pages`、`createDemoApp` 等重复入口，以及没有使用的线条和形状配置字段。

### Minor Changes

- 627dd8c: `@ydesign/core` 新增 `cancelImageCrop` 命令，放弃本次裁剪且不产生历史。`setSelectionStyle`、`setTextStyle`、`toggleTextStyle` 支持组内元素，样式和不透明度命令跳过锁定元素。

  `@ydesign/react-editor` 裁剪工具栏的「取消」可用，选中组时按组内元素类型显示工具，修复文字工具被全部折叠的问题。

- 2bb3ce0: core 新增 `setImageFilter`、`removeImageFilter`，`setImageMask` 支持组内图片。react-editor 为只含图片的组提供图片工具；`EditorThemeScope` 对内置组件和弹层生效；新增 `useThemeScopeAttributes`。
- 3f77e1c: 修复同一页面有多个编辑器时，只有第一个显示画布尺寸拖动条的问题。新增 `setRulerColors` 命令和 `useResolvedThemeMode` Hook，标尺跟随整页或实例的明暗。修复更新 `session.overlay` 的一个字段时丢失其他字段。
- d556484: `@ydesign/react-editor` 默认界面改用 `@ydesign/core` v2。`createStore` 不再依赖 mobx-state-tree，设计内容统一通过 `store.editor.commands` 修改，`store.on('change')` 只在编辑、撤销和重做时通知。删除 `/canvas-view`，新增 `/hooks` 状态 Hooks、`/pages-timeline` 和 `/ui.css`。旧版 Fabric JSON 不能直接载入。

  `@ydesign/core` 新增 `setFontCatalog` 命令、`updatePage` 的 `unit` / `dpi`、快捷键的 `isActive` 选项和渲染器可选的 `unmount`。

- e879f2a: 修复标尺显示/隐藏无效、参考线无法清除的问题，标尺与 `session.overlay` 双向同步。修复离开标尺后光标残留、单击标尺留下隐藏的参考线，以及重新挂载后参考线 id 重复。
- 2484ee5: 形状面板与图形工具栏接入 core v2 图形能力：参数化图形、拖拽绘制、替换形状、图形参数、直线端点，以及描边位置、拐角和线头。`replaceShape`、`updateShapeGeometry`、`swapLineMarkers` 支持组内元素。修复面板插入的虚线过长。
- b43b5df: 修复修改元素属性时界面大范围重渲染、工具栏「更多」里的弹层立即关闭的问题。core 提交时只替换改动的元素及其所在页面，其余引用保持不变；`registerNormalizer` 的回调须替换元素，不能原地修改。react-editor 新增 `useActivePageValue`。
- a51ffd6: `@ydesign/core` 新增 `EditorCommands` 接口，`editor.commands` 的命令名、参数和返回值都有类型检查，自定义命令可用声明合并扩展。根入口不再导出旧 Handler 包装插件，仍可从 `/legacy` 导入。删除 `get:fabric-*` 命令。

  `@ydesign/react-editor` 的 `useCommand` 按命令名推断签名，不再接受泛型参数。

### Patch Changes

- 698fa35: 画板裁剪工作区外内容时，选框和控制点仍绘制在裁剪之上。元素拖出画板后可以看见外框并拖回来。
- 1503f29: 新增 `@ydesign/schema`，用 Zod 定义 schemaVersion 2 设计稿，并导出给 AI 使用的 JSON Schema。`@ydesign/core` 改为从该包再导出类型。`@ydesign/psd-import` 改为输出 `schemaVersion: "2.1.0"` 的 `children` / `text` / `image` 文档。
- Updated dependencies [1503f29]
- Updated dependencies [259096a]
  - @ydesign/schema@1.0.0

## Unreleased

### Major Changes

- **破坏性变更**：公开入口改为 v2 内核。`@ydesign/core` 导出 `createEditor`、文档模型、命令、`FabricRenderer` 与 Fabric 插件；`@ydesign/core/headless` 不含 Fabric。旧版 `Editor + Handlers` 和 `@ydesign/core/legacy` 入口已删除，同时移除 `colord`、`gradient-parser`、`hotkeys-js` 依赖。
- **破坏性变更**：存储格式只接受 `schemaVersion` 主版本为 2 的 JSON。旧 Fabric JSON、`workarea` 信封和 `toLegacyJSON` 已删除。字段清单见文档数据格式说明。
- 文档是唯一事实来源。插件通过命令改文档，渲染器只负责投影。默认安装历史、编辑、图形、文字、字体、参考线、视口和快捷键；Fabric 能力需显式传入插件。
- 图片能力接到文档：滤镜覆盖旧版全集，未知 `type` 原样保存；消除笔提供 `startInpaint` / `exportInpaint` / `applyInpaintResult`，结果写回 `src` 并可撤销。
- 开发者 API 见包内 README。
- 矩形和图形支持描边位置 `inside` / `center` / `outside`。存储格式升到 `schemaVersion: "2.1.0"`，`2.0.0` 文件继续可读。
- 描边位置相对元素几何框（控制器框）。图片不提供描边位置，描边只接受纯色。
- 图片不提供圆角。矩形仍可设置圆角。
- 无蒙版图片描边改用 Fabric 原生矩形描边，支持虚线。有蒙版时沿蒙版轮廓居中描边，避免原生矩形描边被裁掉。
- 文档类型改为从 `@ydesign/schema` 再导出。运行时辅助函数仍留在 core。
- 画板裁剪工作区外内容时，选框和控制点仍绘制在裁剪之上。元素拖出画板后可以看见外框并拖回来。
- `editor.commands`、`registerCommand` 和 `executeCommand` 按新增的 `EditorCommands` 接口检查类型，自定义命令可用声明合并扩展。
- 删除 `createZoomPlugin`、`createEventPlugin`、`createImageStrokePlugin`、`createImageFiltersPlugin`、`createFabricHandlerPlugins` 等旧 Handler 包装插件。Fabric 插件工厂不再接受 `config` 参数，画布尺寸和背景取自当前页。
- 内部计算函数不再从入口导出，如 `normalizePaint`、`gradientToFabricOptions`、`resizeFromTopLeft`、`rotatePointAround`、`toInches`、`createFabricFilters`。
- 删除 `get:fabric-*` 命令。
- 新增 `cancelImageCrop`，放弃本次裁剪并还原图片，不产生历史。
- `setSelectionStyle`、`setTextStyle`、`toggleTextStyle` 支持组内元素。样式和不透明度命令跳过锁定元素。

## 0.4.4

### Patch Changes

- 旋转控件样式优化：
  - 旋转柄改为稿定风格白底圆钮 + Lucide `refresh-ccw` 图标，隐藏连接竖线
  - hover / 拖转时显示 Lucide `rotate-ccw` 自定义光标
  - 裁剪退出后恢复控件时走最新 `createControls`（带上上述补丁）

## 0.4.3

### Patch Changes

- cbaf0b1: 旋转交互与工具栏角度编辑：
  - **@ydesign/core**：扩展默认 `mtr`，按住 Shift 旋转按 10° 吸附（走 Fabric `snapAngle` + `rotationWithSnapping`，避免锚点漂移）；拖转时在旋转柄旁显示角度浮层；新增 `objectsHandler.setAngle()`，输入改角统一走 `rotate()` 绕中心旋转。
  - **@ydesign/react-editor**：顶栏新增可编辑角度输入（`AnglePicker`）；将占位的「移除背景 / 消除笔」移出内置图片工具栏，改由业务通过 `components` / `extendToolbar`（如 demo `custom-toolbar`）注入。

> 仅记录主要能力变更；琐碎修复与依赖 bump 不收录。完整提交历史见 Git。

## 0.4.2

- HistoryHandler 新增 `exportStacks` / `importStacks`，支持按页导出与恢复画布 undo/redo 栈，供多页统一撤销时间线使用。

## 0.4.0

- 新增多页编辑器底层：SceneHandler 页面切换与缩略图；历史初始化时发出 UI 状态事件。

## 0.3.0 _（2026-06-22）_

> **破坏性变更**：移除 `nanoid` 重导出，请改用 `generateObjectId()`。

- **GuidelinesHandler**：智能参考线改为两阶段触发（先显示提示，再吸附）；每轴只吸附最近候选。
- 新增 `generateObjectId()`；`fabric` 升级至 `^6.9.1`。

## 0.2.1 _（2026-05）_

- **RulerHandler**：标尺 + 可拖参考线（刻度自适应、拖回标尺删除、对持久化透明）。

## 0.2.0 _（2026-04）_

- **InpaintHandler**：橡皮擦模式、笔画级撤销/重做、`inpaint:status`、`replaceTargetImageSrc`。

## 0.1.9 _（2026-03）_

- **InpaintHandler**：涂抹 / 框选 / 圈选三种模式，可导出 mask。
- **ImageStrokeHandler**：图片虚线 / 内外描边。

## 0.1.x

- 首批 Handler 体系落地（Workarea / Zoom / Objects / History / Scene / Crop / Guidelines 等）与 `Editor` 事件总线。
