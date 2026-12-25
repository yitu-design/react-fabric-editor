# 更新日志

## Unreleased

**不兼容升级**，迁移对照见 [README](./README.md#从-08x-迁移)。

- 默认界面改用 `@ydesign/core` v2：文档、选区和历史由 core 管理，修改统一走 `store.editor.commands`。
- `createStore` 不再基于 mobx-state-tree，宿主可以移除该依赖。`selectedElements` 返回文档元素，不再是 Fabric 对象。
- `store.on('change')` 只在编辑、撤销和重做时通知，载入和切页不再触发。
- 删除 `@ydesign/react-editor/canvas-view`，改用 `@ydesign/react-editor/hooks`。
- 新增 `@ydesign/react-editor/pages-timeline` 和 `@ydesign/react-editor/ui.css`。
- `store.editor.commands` 和 `useCommand` 有完整类型。`useCommand` 按命令名推断签名，不再接受泛型参数。
- `Toolbar` 的 `components` 补齐 `ToolbarComponents` 类型；新增 `toolbars` 属性支持按编辑器实例替换整栏，互不干扰。移除 `config` 中的 `unstable_registerToolbarComponent` 和 `textbox` 类型别名。
- 修复修改元素属性时工具栏整体重建、「更多」里的弹层立即关闭的问题。
- 修复工具栏排不下时撑宽画布区、按钮超出屏幕的问题。
- 修复标尺显示/隐藏无效、参考线无法清除的问题。
- 修复鼠标离开标尺后光标停留在缩放图标、在标尺上单击留下看不见的参考线、重新打开画布后参考线编号重复的问题。
- 形状面板支持在画布上拖拽绘制；多边形、星形和圆角矩形插入后可继续调整。图形工具栏新增替换形状、图形参数、直线端点，以及描边位置、拐角和线头。
- `PathPoolItem` 新增 `geometry`、`aspect`、`cornerRatio`，`type` 只保留 `rect`；`PathListItem` 新增 `labelKey`。`PathShapeLibs` 去掉重复形状，「常规形状」并入「常用形状」。
- 修复形状面板插入的虚线过长。
- 新增 `useActivePageValue`，只订阅当前页的某个字段。侧栏面板不再随元素属性变化重渲染。
- `Slider` 的 `aria-label` 现在作用于可聚焦的滑块。
- 选中只含图片的组时显示图片工具，翻转、滤镜、描边、投影和蒙版可用；裁剪和铺满页面只支持单独的图片。
- 拖动滤镜滑杆合并为一条历史，多选图片时也只产生一条。
- `EditorThemeScope` 对内置组件和弹层生效，可按编辑器分别设置明暗和主色。新增 `useThemeScopeAttributes`。
- 画布标尺跟随整页或 `EditorThemeScope` 的明暗。新增 `useResolvedThemeMode`，读取当前实际生效的明暗。
- 修复同一页面有多个编辑器时，只有第一个能拖动画布边缘调整尺寸的问题。
- 子路径入口改为逐个列出，`/utils/*`、`/toolbar/*`、`/components/*` 等通配路径不再开放，公开路径见 README。
- 删除重复入口：`/style.css` 改用 `/ui.css`，`/pages` 改用 `/pages-timeline`，`createDemoApp` 改用 `createDesignEditorApp`，字体函数只从 `/utils/fonts` 导出。
- `config` 删除 `LinePoolItems`、`ShapePathFormulasKeys`、折线和曲线预设，以及 `PathPoolItem` 和 `LinePoolItem` 中没有使用的字段。
- 旧版 Fabric JSON 不能直接载入。

## 0.8.2

### Patch Changes

- cbaf0b1: 旋转交互与工具栏角度编辑：
  - **@ydesign/core**：扩展默认 `mtr`，按住 Shift 旋转按 10° 吸附（走 Fabric `snapAngle` + `rotationWithSnapping`，避免锚点漂移）；拖转时在旋转柄旁显示角度浮层；新增 `objectsHandler.setAngle()`，输入改角统一走 `rotate()` 绕中心旋转。
  - **@ydesign/react-editor**：顶栏新增可编辑角度输入（`AnglePicker`）；将占位的「移除背景 / 消除笔」移出内置图片工具栏，改由业务通过 `components` / `extendToolbar`（如 demo `custom-toolbar`）注入。

- Updated dependencies [cbaf0b1]
  - @ydesign/core@0.4.3

> 仅记录主要能力变更；琐碎修复、旧 UI 包迁移细节与依赖 bump 不收录。完整提交历史见 Git。

## 0.8.1

### Patch Changes

- Fix missing main entry type declarations (`app.d.ts` not emitted).

## 0.8.0

- 多页体验：模板落点弹窗（单选 + 确认）；
- Pages 缩略图尺寸优化；
- 工具栏添加文字下拉；
- 撤销/重做统一走 store 时间线；
- DiscreteSlider 离散档位滑块。

## 0.7.0

- UI 层稳定为**内置 shadcn** 组件与语义 CSS 变量；内置主题系统（`ThemeSwitcher`，多套预设）。
- 修复多页切换时图片裁剪状态未重置。

## 0.6.0

- 新增多页 UI：底部 Pages 时间轴，切页时与撤销/重做状态同步。

## 0.5.0

> **破坏性变更**：业务壳迁出 SDK。

- 将 project、topbar、业务 API、证件照 / 消除笔等业务面板迁出，仅保留画布 UI 骨架与 Section 扩展机制。
- 移除 `/project`、`/topbar` 及 `setBaseURL` / `setAPI`；新增 `Section.nonClosable` 等扩展点。

## 0.3.0 _（2026-06）_

- 构建迁移至 Vite（多入口 ESM + UMD bundle）；`@ydesign/react-editor/bundle` 可供 CDN 使用。

## 0.2.9 _（2026-05）_

- **`<RulerButton />`**：画布标尺与参考线开关。

## 0.2.8 _（2026-04）_

- 消除笔面板：橡皮擦、撤销/重做；圈选体验对齐套索手感。

## 0.1.x

- 首版编辑器 UI：SidePanel（模板 / 文字 / 图片等）、动态 Toolbar、Workspace、MST Store、i18n 与字体管理。
