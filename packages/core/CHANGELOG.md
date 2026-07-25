# 更新日志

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
