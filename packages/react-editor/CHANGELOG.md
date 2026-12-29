# 更新日志

## 1.1.1

### Patch Changes

- 移动端检测与强制类对齐：`isMobile()` 补上 `.yd-mobile` 检测，断点与 `mobileStyle` 统一为 `width < 768`。
- 移动端侧栏遮罩与面板层级：移动端将遮罩与面板一起 Portal 到 `document.body`，底部 Tab 相应抬高，解决遮罩盖不住 Topbar / Toolbar 的问题；Tab 再点关闭改为仅移动端生效。
- 选素材后自动收起面板：统一关闭类名为 `yd-close-panel`，修复图片、文字、形状、线条点选后移动端面板不收起。
- 形状面板：将「线条」分组移至形状列表第一位。

## 1.1.0

### Minor Changes

- 新增选区旁悬浮 **Tooltip**（`@ydesign/react-editor/canvas/tooltip`），默认随 `Workspace` 开启；可 `tooltip={false}` 或传入 `components` / `tooltipSafeArea`。
- 新增画布右键 **Context Menu**（`@ydesign/react-editor/canvas/context-menu`），默认随 `Workspace` 开启；可 `contextMenu={false}`。
- 位置面板增加 **W / H / X / Y** 数值输入，支持精确改尺寸与坐标。

### Patch Changes

- 配合 `@ydesign/core@1.0.1`：锁定元素不进全选/框选，锁定后隐藏变换手柄。

## 1.0.3

### Patch Changes

- 工具栏等 UI 组件补上 observer，修复语言切换后文案不更新。（1.0.2 曾卡在 npm staged，以 1.0.3 正式公开。）

## 1.0.2

### Patch Changes

- 工具栏等 UI 组件补上 observer，修复语言切换后文案不更新。（npm staged，未公开。）

## 1.0.1

### Patch Changes

- 移除源码中的竞品命名痕迹，移动端强制类名改为 `yd-mobile`。

## 1.0.0

### Major Changes

- d556484: `@ydesign/react-editor` 默认界面改用 `@ydesign/core` v2。`createStore` 不再依赖 mobx-state-tree，设计内容统一通过 `store.editor.commands` 修改，`store.on('change')` 只在编辑、撤销和重做时通知。删除 `/canvas-view`，新增 `/hooks` 状态 Hooks、`/pages-timeline` 和 `/ui.css`。旧版 Fabric JSON 不能直接载入。

  `@ydesign/core` 新增 `setFontCatalog` 命令、`updatePage` 的 `unit` / `dpi`、快捷键的 `isActive` 选项和渲染器可选的 `unmount`。

- 259096a: 收紧公开入口。`@ydesign/core` 删除 `/legacy`、旧 Handler 包装插件和内部计算函数的导出，Fabric 插件工厂不再接受 `config` 参数。`@ydesign/react-editor` 的子路径改为逐个列出，删除 `/style.css`、`/pages`、`createDemoApp` 等重复入口，以及没有使用的线条和形状配置字段。

- 主题预设只保留 `neutral`（黑）、`blue`、`red`、`yellow`，其余颜色已删除。本地存有已删除的预设时回退到默认主题。

### Minor Changes

- 627dd8c: `@ydesign/core` 新增 `cancelImageCrop` 命令，放弃本次裁剪且不产生历史。`setSelectionStyle`、`setTextStyle`、`toggleTextStyle` 支持组内元素，样式和不透明度命令跳过锁定元素。

  `@ydesign/react-editor` 裁剪工具栏的「取消」可用，选中组时按组内元素类型显示工具，修复文字工具被全部折叠的问题。

- 67a4604: `@ydesign/core` 公开入口改为 v2：`createEditor`、文档、命令、`FabricRenderer` 与 Fabric 插件。旧 `Editor + Handlers` 已删除。存储只接受 schema 2.x，旧 Fabric JSON 兼容层已删除。图片滤镜全集和消除笔命令写入文档。矩形和图形支持描边位置。图片描边只接受纯色：无蒙版使用 Fabric 原生矩形描边，有蒙版沿轮廓居中描边，不提供圆角。
- 2bb3ce0: core 新增 `setImageFilter`、`removeImageFilter`，`setImageMask` 支持组内图片。react-editor 为只含图片的组提供图片工具；`EditorThemeScope` 对内置组件和弹层生效；新增 `useThemeScopeAttributes`。
- 3f77e1c: 修复同一页面有多个编辑器时，只有第一个显示画布尺寸拖动条的问题。新增 `setRulerColors` 命令和 `useResolvedThemeMode` Hook，标尺跟随整页或实例的明暗。修复更新 `session.overlay` 的一个字段时丢失其他字段。
- e879f2a: 修复标尺显示/隐藏无效、参考线无法清除的问题，标尺与 `session.overlay` 双向同步。修复离开标尺后光标残留、单击标尺留下隐藏的参考线，以及重新挂载后参考线 id 重复。
- 2484ee5: 形状面板与图形工具栏接入 core v2 图形能力：参数化图形、拖拽绘制、替换形状、图形参数、直线端点，以及描边位置、拐角和线头。`replaceShape`、`updateShapeGeometry`、`swapLineMarkers` 支持组内元素。修复面板插入的虚线过长。
- b43b5df: 修复修改元素属性时界面大范围重渲染、工具栏「更多」里的弹层立即关闭的问题。core 提交时只替换改动的元素及其所在页面，其余引用保持不变；`registerNormalizer` 的回调须替换元素，不能原地修改。react-editor 新增 `useActivePageValue`。
- 0cb9bd7: `Toolbar` 新增 `ToolbarComponents`、`ElementToolbarProps`、`ToolbarRegistry` 类型；新增 `toolbars` 属性支持按编辑器实例替换整栏，互不干扰。移除 `config` 中的 `unstable_registerToolbarComponent` 和 `textbox` 类型别名。
- a51ffd6: `@ydesign/core` 新增 `EditorCommands` 接口，`editor.commands` 的命令名、参数和返回值都有类型检查，自定义命令可用声明合并扩展。根入口不再导出旧 Handler 包装插件，仍可从 `/legacy` 导入。删除 `get:fabric-*` 命令。

  `@ydesign/react-editor` 的 `useCommand` 按命令名推断签名，不再接受泛型参数。

### Patch Changes

- Updated dependencies [698fa35]
- Updated dependencies [627dd8c]
- Updated dependencies [67a4604]
- Updated dependencies [2bb3ce0]
- Updated dependencies [3f77e1c]
- Updated dependencies [d556484]
- Updated dependencies [e879f2a]
- Updated dependencies [1503f29]
- Updated dependencies [2484ee5]
- Updated dependencies [b43b5df]
- Updated dependencies [259096a]
- Updated dependencies [a51ffd6]
  - @ydesign/core@1.0.0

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
