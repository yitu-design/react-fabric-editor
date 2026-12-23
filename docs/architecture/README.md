# YDesign SDK 架构与 AI 接手指南

## 接手先读

这份文档解释**为什么这样拆、改动应该归谁**。[迁移路线图](./sdk-migration.md) 是唯一的进度记录，包含下一项任务、验收和回退点。[文档数据格式](./document-schema.md) 是 v1.0.0 写入用户文件的字段清单。接手时先读路线图顶部，再按任务核对下面的源码入口。不要根据目标设计推断某个包、命令或测试已经存在。

- **公开架构**：`@ydesign/core` 提供 `createEditor`、文档模型、命令和插件；`FabricRenderer` 把文档投影到画布。`@ydesign/core/headless` 不含 Fabric。开发者文档见 [packages/core/README.md](../../packages/core/README.md)。
- **旧界面**：`@ydesign/react-editor` 默认 UI 仍走 `@ydesign/core/legacy` 的 `Editor + Handlers`。新项目不要从根入口引用旧 API。
- **迁移原则**：同一操作只有一个写入方。文档是唯一事实来源。禁止用互相监听的两个可写 Store 保持同步。
- **存储格式**：只读写 `schemaVersion` 主版本为 2 的 JSON，当前写出 `2.1.0`。结构定义在 [`@ydesign/schema`](../../packages/schema)，字段清单见 [document-schema.md](./document-schema.md)。

排查时先判断问题属于哪条链路：画布交互看 [EventHandler](../../packages/core/src/handlers/EventHandler.ts)，切页与保存看 [MST Store](../../packages/react-editor/src/store/store.ts)，工具栏读数看 [CanvasView](../../packages/react-editor/src/canvas-view/canvas-view.ts)，扩展 UI 看 [React SDK 使用说明](../../packages/react-editor/README.md)。

## 现状：一次编辑经过哪些地方

### 初始化和状态归属

1. [应用入口](../../packages/react-editor/src/app.tsx) 组合侧栏、工具栏、工作区和缩放控件。公开的 [`model/store`](../../packages/react-editor/src/model/store.ts) 是兼容导出，实际 `createStore` 和多页逻辑在 [`store/store.ts`](../../packages/react-editor/src/store/store.ts)。
2. [WorkspaceCanvas](../../packages/react-editor/src/canvas/workspace-canvas.tsx) 挂载固定 ID 的 `<canvas>`，创建 `Editor`，注入 MST 的 setter，调用 `setupEditorListeners()` 并绑定共享的 `canvasView`。它还在 Fabric 的 `after:render` 中计算透明棋盘格位置。
3. [Editor](../../packages/core/src/editor.ts) 继承 [EventManager](../../packages/core/src/event-manager.ts)，初始化 [CustomCanvas](../../packages/core/src/canvas.ts) 和所有 Handler。[Base](../../packages/core/src/handlers/Base.ts) 把 Fabric 画布、编辑器、配置和状态传给每个 Handler。[公共类型](../../packages/core/src/common/interfaces.ts) 的 `ILayer`、`ITemplate` 也依赖 Fabric，单换初始化代码无法替换引擎。
4. 没有注入外部状态时，[State](../../packages/core/src/state.ts) 只保存字段。注入 MST 时，`setActiveObject` 写选中 ID，`setObjects` 写当前页对象镜像，`setZoomRatio` 写显示比例。`store.selectElements(ids)` 本身不改变真实画布选区，`store.setScale()` 也不执行画布缩放。
5. [CanvasView](../../packages/react-editor/src/canvas-view/canvas-view.ts) 同时订阅 Fabric 和 Editor 事件。[React Hooks](../../packages/react-editor/src/canvas-view/use-canvas-view.ts) 用 `useSyncExternalStore` 读取快照。`selection` 保留组，`shapes` 展开到叶子，`selectionAngle` 来自整个活动对象。当前 `canvasView` 是模块单例，第二次 `attach` 会解绑前一个实例。

### 工具栏输入角度与画布拖拽

**输入角度**：[AnglePicker](../../packages/react-editor/src/toolbar/angle-picker.tsx) 将显示角度转换到 `[0, 360)`，调用 [ObjectsHandler.setAngle](../../packages/core/src/handlers/ObjectsHandler.ts)，再手动 `canvasView.refresh('set-angle')`。Handler 检查 `lockRotation`，对活动对象执行 `rotate()`、`setCoords()` 和 `requestRenderAll()`，防抖保存历史。直接设置 `angle` 可能改变旋转中心；多选也不能把同一绝对角度赋给每个元素。

**拖动画布元素**：Fabric 先改变活动对象。`CanvasView` 对移动、缩放、旋转按帧合并，只更新实时选区相关数据，不在每帧重建图层列表。结束时 `EventHandler.objectModified` 分流裁剪、参考线和文本缩放等情况；普通编辑调用 [HistoryHandler.save](../../packages/core/src/handlers/HistoryHandler.ts)。它保存旧状态、读取画布 JSON，再调用 `updateContextObjects()` 更新镜像。历史保存目前还承担状态同步职责。

### 多页、持久化和撤销

- 当前页未提交的变化可能只在画布上；非当前页的完整内容在 `pages[].data`。`_commitActivePage()` 通过 [SceneHandler](../../packages/core/src/handlers/SceneHandler.ts) 导出当前页。切页需处理裁剪、选区、缩略图和页内历史，不能把加载中的空画布保存成用户内容。
- [文档转换](../../packages/core/src/document/document.ts) 识别 `objects[]`、`pages[]` 和旧 `ydesign-document` 的 `scenes[]`。内存 `PageSnapshot.data` 仍是 `ITemplate`，`workarea` 是特殊矩形，参与尺寸和背景转换。工程导出省略页名和缩略图，草稿保留。
- [历史数据结构](../../packages/core/src/document/history.ts) 中，`document` 条目存页面快照，`canvas` 条目只存 `pageId`。实际页内栈由 `HistoryHandler` 和 MST 的按页缓存维护。MST 根据 `history:changed` 协调时间线。不能只调用底层画布撤销来替代跨页 `store.undo()`。

## 目标设计：单个 Core，按接口替换渲染器

以下目录、子路径和 API 是**拟议设计**，不是当前可用的接口。实际导出以 [Core](../../packages/core/package.json) 和 [React Editor](../../packages/react-editor/package.json) 的包配置为准。

### 包内分层与入口

- `packages/core/src/models/`、`store/`、`commands/`、`events/`：持有纯数据、实例状态和写入规则。文档编辑、撤销和序列化不需要挂载画布，也不依赖 React 或 Fabric 类型。
- `packages/core/src/plugin/` 负责插件注册、依赖检查和生命周期；`plugins/` 放官方功能和默认组合。通用插件不导入具体渲染器。
- `packages/core/src/renderer/types.ts` 定义 `Renderer`；`renderer/fabric/` 放 `FabricRenderer`、对象转换、原生事件和控制点。第三方只实现接口，无须继承 Fabric 类或再实现一层 Adapter。
- `packages/react-editor` 内提供 Provider、Hooks、基础控件和完整 UI；可通过 `@ydesign/react-editor/hooks` 单独使用绑定。未来 Vue UI 也消费同一个 Core。

```ts
// 默认入口：不传 renderer 时使用内置 FabricRenderer。
import { createEditor } from '@ydesign/core';
const editor = createEditor({ width: 1080, height: 1080 });
```

```ts
// 自定义入口：调用方提供实现，不加载默认 Fabric 代码。
import { createEditor, type Renderer } from '@ydesign/core/headless';
import { MyRenderer } from './my-renderer';

const renderer: Renderer = new MyRenderer();
const editor = createEditor({ renderer, defaultPlugins: false });
```

默认入口也接受 `renderer`，但仅传参不能保证打包器移除 Fabric。`@ydesign/core/headless` 必须从公共内核直接导出，不经过默认入口、Fabric 专用插件或旧类型重导出。**不打包 Fabric 不代表安装时不下载 Fabric**：当前它是 Core 的直接依赖。只有出现成熟的第二引擎或明确的安装体积需求时，再评估拆包或可选依赖。

### Renderer 与插件的分工

`Renderer` 的最小职责是 `mount`、`render`、`applyChanges`、`setSelection`、`setViewport`、`resize`、`onInput` 和 `destroy`。浏览器实现自行创建绘制表面，Workspace 只提供容器。渲染器把纯数据映射到原生对象，向 Core 回报标准化输入；对齐、锁定、历史等业务规则不进入接口。

- **通用插件**通过 `definePlugin` 声明名称、依赖和 `setup`，注册命令、快捷键或订阅，返回清理函数。历史、图层、对齐等逻辑只依赖文档与会话。
- **渲染器专用插件**可声明 `renderer: 'fabric'`，直接复用 Fabric 的裁剪控制点、滤镜、描边或消除笔实现。有跨引擎需求再提炼可选能力，不为了假设中的渲染器预先统一所有细节。替换引擎时可提供对应插件或禁用功能，不要求模拟 Fabric 对象。
- **默认组合**：`plugins` 追加到默认集合；`defaultPlugins: { history: { limit: 100 }, ruler: false }` 配置或关闭单项；`defaultPlugins: false` 只安装显式传入的插件。替换同名内置插件要先关闭原插件。无头入口只组合通用插件，专用实现由调用方显式引入。

### 数据、命令和通知

1. **文档**持有版本、页面、元素、资源引用和设计属性。页面有尺寸与背景；`workarea` 只在旧格式转换和渲染内部出现。保存使用稳定 ID 和纯数据，不保存 Canvas、DOM、函数或可变原生对象。
2. **会话**持有当前页、选中 ID、视口和工具。切页本身不生成文档修改历史；旧输出仍按原契约携带 `activePageId`。历史可用性由历史插件提供。
3. **交互预览**持有拖拽中的几何、裁剪暂态和吸附提示。可高频刷新，但不直接触发自动保存。**UI 本地状态**包括侧栏、搜索词、弹窗、主题和输入框尚未提交的草稿。
4. **命令**表达意图并校验权限、锁定和所需能力。**事务**原子提交一个或多个文档变化，产生修订号及可撤销信息。无变化、被拒绝或取消的操作不进入历史。撤销和重做更新文档但不再次压入普通编辑记录。
5. **快照**回答“现在是什么”。无变化时保持引用稳定，选择器只通知受影响的订阅方。**类型化事件**回答“刚才发生了什么”，用于保存、导出结果和错误通知；载荷用 ID、修订号和纯数据，订阅返回解绑函数。禁止靠事件回调再写一份文档镜像。

对外以 `editor.getState()` 读取快照，`editor.subscribe(listener)` 或 `editor.subscribe(selector, listener)` 订阅状态，`editor.commands` 发起修改，`editor.on('document:changed', listener)` 处理副作用。事务默认由命令内部管理；需要跨命令合并时才用 `editor.transaction(...)`。关闭历史插件不应影响状态更新和文档变更通知。

### 两种输入，共用一次提交

- **工具栏旋转**：输入框保留显示草稿；确认后发出设置选区角度的命令。变换插件读取选区和锁定状态，以选区中心计算变换，一次提交所有受影响元素。Renderer 应用变更，角度控件订阅新快照，无需手动刷新。
- **画布拖拽**：开始时记录页、元素 ID 和初始变换；移动时由 Renderer 局部预览，按帧发布几何信息；松手时只提交相对初始状态的最终变化。取消时恢复初始投影。切页或卸载后丢弃已失效的交互回调。
- **防重复**：区分用户输入与程序投影。Renderer 给投影关联修订号或操作标识，过滤自身回写引起的原生事件。旧入口转发后不再调用旧 `save()`；同一次提交只发一次文档变更通知，启用历史时只记一条。

### Handler 迁移索引

以下按[当前 Handler 目录](../../packages/core/src/handlers)的类名查找。分类描述职责的去向，不要求逐文件改名或一个类对应一个包。

**通用插件与会话逻辑**

- `LockHandler`：依赖选区，写锁定属性；变换命令也必须检查锁定，不能只禁用按钮。
- `LayerHandler`：按页面或组内的元素 ID 和顺序移动图层，不使用包含 `workarea` 的 Fabric 下标。
- `AlignmentHandler`：依赖选区和统一几何规则，批量对齐只提交一次。
- `HistoryHandler`：订阅已提交的事务，合并页结构和元素变更历史，替代按页 Fabric JSON 栈。
- `HotkeyHandler`：按编辑器焦点触发已注册命令；输入框编辑期间让出按键，卸载时解绑。
- `ZoomHandler`：维护会话视口及缩放规则，Renderer 执行投影，不把缩放写入文档。

**业务与渲染混合的功能（允许先保留为 Fabric 专用插件）**

- `ObjectsHandler`：拆出增删、选择、组合、变换与文本样式命令；原生对象创建、渐变和坐标换算留在 Renderer。
- `SceneHandler`：页面增删切换归文档与会话；旧模板读写归转换层；缩略图依赖导出能力。
- `WorkareaHandler`：宽高和背景归页面，适配视口归会话，工作区绘制和容器监听归浏览器实现。
- `ResizeHandler`：页面尺寸约束归命令，拖动条、指针监听和预览归交互层；结束才提交尺寸。
- `GuidelinesHandler`：吸附计算读取统一几何，辅助线走覆盖层，不混入文档元素。
- `RulerHandler`：刻度、参考线交互依赖视口与覆盖层；保持现有参考线不触发历史和保存的约定。
- `ImageCropHandler`：裁剪参数与确认、取消归插件；[裁剪控制点](../../packages/core/src/handlers/cropping) 留在 Fabric 实现。
- `ImageFiltersHandler`：插件保存滤镜参数，由引擎能力执行滤镜。
- `ImageStrokeHandler`：描边参数归文档，透明轮廓计算及导出还原归图像实现。
- `InpaintHandler`：工具模式和确认流程归插件，笔迹预览和蒙版生成依赖绘制能力。

**渲染器和运行时基础设施**

- `CustomHandler`：Fabric 控制点定制、旋转提示等留在 `FabricRenderer`；实例主题不能通过共享原型修改其他画布。
- `EventHandler`：原生事件转换留在 Renderer，缩放、裁剪、选区和历史分发给对应插件，提示文案归 UI。
- `RendererHandler`：图像、SVG 和导出限制检查归渲染器可选能力；旧画布 JSON 归兼容层，新文档序列化归 Core。
- `Base` 与 `CustomCanvas`：用实例级插件上下文替代共享的 Fabric 基类；原生画布只暴露给对应的渲染实现和专用插件。

插件安装前检查重复名称、命令冲突、依赖缺失和循环依赖。引擎不匹配或必需能力缺失时拒绝启用对应功能并报告原因；可选能力缺失时隐藏或禁用操作，保留原始数据。卸载按依赖逆序注销命令、事件、快捷键，取消未完成的帧与异步工作，最后释放渲染器。多次清理不得影响其他实例。

### React 扩展与主题

- [SidePanel](../../packages/react-editor/src/side-panel/side-panel.tsx) 已支持 Section 对象和名称，顶层应用仍按名称过滤。目标是按实例传入有稳定 ID 的有序列表，支持插入、替换和移除，不修改共享的 `DEFAULT_SECTIONS`。
- [Toolbar](../../packages/react-editor/src/toolbar/toolbar.tsx) 当前用模块级类型注册表和 `components`。目标是实例级工具栏映射和有类型的 Slots：`undefined` 用默认值，`null` 隐藏，组件值替换。业务面板可复用[基础控件](../../packages/react-editor/src/components/ui)，不必访问 Renderer。
- [全局样式](../../packages/react-editor/src/styles/globals.css) 使用 `:root` 和 `.dark`，[主题模块](../../packages/react-editor/src/theme/themes.ts) 写 `document.documentElement`。目标是在编辑器根节点设置模式和 `--yd-*` 变量，局部映射现有语义变量。提供预设 CSS、稳定的 `data-slot` 及实例内 Portal 容器，覆盖[弹出层](../../packages/react-editor/src/components/ui/popover.tsx)等脱离原 DOM 层级的内容。
- 选框、控制点、标尺和参考线通过语义化画布样式传给 Renderer。样式变更不改设计稿、不入历史。**页面背景色是设计内容，工作区底色是主题**。画板会裁掉工作区外的元素内容，选框和控制点保持可见，避免元素拖出画板后找不回来。

可延后决定：External Store 的内部库、快照与增量历史的取舍、是否移除 MST 或 styled-components。先验证数据同步、插件生命周期和实例隔离，再按实际成本选择实现。
