# YDesign SDK 架构与 AI 接手指南

## 接手先读

这份文档解释**为什么这样拆、改动应该归谁**。[迁移路线图](./sdk-migration.md) 是唯一的进度记录，包含下一项任务、验收和回退点。[文档数据格式](./document-schema.md) 是 v1.0.0 写入用户文件的字段清单。接手时先读路线图顶部，再按任务核对下面的源码入口。不要根据目标设计推断某个包、命令或测试已经存在。

- **公开架构**：`@ydesign/core` 提供 `createEditor`、文档模型、命令和插件；`FabricRenderer` 把文档投影到画布。`@ydesign/core/headless` 不含 Fabric。开发者文档见 [packages/core/README.md](../../packages/core/README.md)。
- **默认界面**：`@ydesign/react-editor` 已切到 v2 命令和快照，结构与规则见 [React Editor UI 架构](./react-editor-ui.md)。旧的 `Editor + Handlers` 已删除。
- **迁移原则**：同一操作只有一个写入方。文档是唯一事实来源。禁止用互相监听的两个可写 Store 保持同步。
- **存储格式**：只读写 `schemaVersion` 主版本为 2 的 JSON，当前写出 `2.1.0`。结构定义在 [`@ydesign/schema`](../../packages/schema)，字段清单见 [document-schema.md](./document-schema.md)。

排查时先判断问题属于哪条链路：画布显示和交互看 [FabricRenderer](../../packages/core/src/renderer/fabric/fabric-renderer.ts)，编辑规则看 [core 插件](../../packages/core/src/plugins)，工具栏读数看 [React Hooks](../../packages/react-editor/src/hooks/index.tsx)，保存看 [Store](../../packages/react-editor/src/store/store.ts) 的 `on('change')`。

## 现状：一次编辑经过哪些地方

1. [`createStore`](../../packages/react-editor/src/store/store.ts) 创建 v2 编辑器并安装 Fabric 插件。[Workspace](../../packages/react-editor/src/canvas/workspace.tsx) 只提供挂载容器。
2. **工具栏操作**：组件调用 `store.editor.commands`，命令在一次事务里修改文档并记录历史，渲染器按变更更新画布，Hooks 通知受影响的组件。
3. **画布拖拽**：移动时渲染器按帧上报 `preview`，不改文档；松手后提交一次，产生一条历史。
4. **保存**：文档变化触发 `document:changed`。`store.on('change')` 只转发命令和历史引起的变化，宿主再调用 `store.toJSON()`。
5. **多页和撤销**：所有页面都在同一份文档里，页面操作与元素操作共用一条历史。切页只改会话，不进历史。

## 设计依据：单个 Core，按接口替换渲染器

本节记录拆分时的设计依据，主体已经落地，个别细节可能与实现不同。实际导出以 [Core](../../packages/core/package.json) 和 [React Editor](../../packages/react-editor/package.json) 的包配置为准。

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

迁移已完成。[handlers](../../packages/core/src/handlers) 只剩 Fabric 插件内部使用的六个：

- `WorkareaHandler`：绘制工作区、监听容器尺寸。宽高和背景归页面。
- `ResizeHandler`：拖动条与预览，拖动结束才把尺寸写回文档。
- `RulerHandler`：刻度和参考线。状态在 `session.overlay`，不进历史和文件。
- `GuidelinesHandler`：拖动时的吸附和智能参考线。
- `CustomHandler`：选框、控制点和旋转提示。
- `InpaintHandler`：消除笔的笔迹预览和蒙版，工具模式和确认流程归插件。

其余能力都由 `editor.commands` 和 `FabricRenderer` 提供。

插件安装前检查重复名称、命令冲突、依赖缺失和循环依赖。引擎不匹配或必需能力缺失时拒绝启用对应功能并报告原因；可选能力缺失时隐藏或禁用操作，保留原始数据。卸载按依赖逆序注销命令、事件、快捷键，取消未完成的帧与异步工作，最后释放渲染器。多次清理不得影响其他实例。

### React 扩展与主题

- [SidePanel](../../packages/react-editor/src/side-panel/side-panel.tsx) 接收 Section 对象或名称数组。扩展时传入新数组，不修改共享的 `DEFAULT_SECTIONS`。
- [Toolbar](../../packages/react-editor/src/toolbar/toolbar.tsx) 使用模块级[注册表](../../packages/react-editor/src/toolbar/registry.ts)和 `components`。`toolbars` 属性按实例替换整栏，`components` 有类型。
- [ThemeSwitcher](../../packages/react-editor/src/theme/theme-switcher.tsx) 修改整个页面的主题。[EditorThemeScope](../../packages/react-editor/src/hooks/theme-scope.tsx) 按编辑器设置主题，对内置组件和弹层生效。
- 选框、控制点、标尺和参考线通过语义化画布样式传给 Renderer。样式变更不改设计稿、不入历史。**页面背景色是设计内容，工作区底色是主题**。画板会裁掉工作区外的元素内容，选框和控制点保持可见，避免元素拖出画板后找不回来。

可延后决定：是否移除 `styled-components`。
