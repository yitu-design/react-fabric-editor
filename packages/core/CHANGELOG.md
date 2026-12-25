# 更新日志

## Unreleased

### Major Changes

- **破坏性变更**：公开入口改为 v2 内核。`@ydesign/core` 导出 `createEditor`、文档模型、命令、`FabricRenderer` 与 Fabric 插件；`@ydesign/core/headless` 不含 Fabric。旧版 `Editor + Handlers` 和 `@ydesign/core/legacy` 入口已删除，同时移除 `colord`、`gradient-parser`、`hotkeys-js`、`westures` 依赖。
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
