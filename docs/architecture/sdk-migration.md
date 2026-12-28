# YDesign SDK 渐进迁移路线图

## 接手记录（唯一进度来源）

- **最终目标**：先完成 `@ydesign/core` 重构，再完成 `@ydesign/react-editor` 重构。系统稳定后两个包都发布 v1.0.0，因此现在确定的公开 API 须保持稳定。每次关键修改都提交 Git 并同步文档。
- **当前阶段**：2026-12-28，**本地版本已升到 1.0.0，尚未发布到 npm**。`@ydesign/schema`、`@ydesign/core`、`@ydesign/react-editor` 均为 `1.0.0`；`create-ydesign` 为 `0.2.1`（不在 Changesets 管理内，需单独 `npm publish`）。默认 React UI 已切到 v2（提交 `d556484`），无旧 core / MST / `CanvasView` 兼容层。
- **当前唯一写入方**：`editor.commands`。MobX 只保存侧栏状态和公共字体目录，见 [React Editor UI 架构](./react-editor-ui.md)。
- **公开 API**：内置命令的签名以 [`EditorCommands`](../../packages/core/src/plugin/commands.ts) 为准，注册时按它校验。`@ydesign/core` 只导出 v2 使用的 Fabric 插件，`/legacy` 入口、旧 `Editor` 和旧 Handler 已删除。`@ydesign/react-editor` 的子路径逐个列在 `package.json` 的 `exports`，未列出的文件不公开。主题预设只保留 `neutral`（黑）、`blue`、`red`、`yellow`，其余已删除（提交 `85127d8` / `cb92402`）。
- **文档与仓库整理**（2026-12-28）：
  - 新建 Fumadocs 中文开发文档站 [`apps/docs`](../../apps/docs)（目录对齐 [Polotno docs](https://polotno.com/docs/)），根 [`README.md`](../../README.md) 已按开源发布重写。
  - 删除过时的 [`RELEASING.md`](../../RELEASING.md)；发版说明合并进 [`.changeset/README.md`](../../.changeset/README.md)。同步删除旧文档站的 `scripts/sync-changelog.mjs`、失效的 `dev:demo-store`，以及只检查 `scripts/` 的根 `tsconfig.json`。`eslint` / `.prettierignore` 已适配 Next 文档站产物。
  - 文档示例经类型核对后修正三处错误用法：`pxToUnit` / `unitToPx` 改为对象参数；`@ydesign/schema` 无 `designDocumentSchema`，改为 `parseDesign` / `validateDesign`（提交 `f6df8e8`）。
- **已验证**（升 1.0.0 与主题删减前的基线；升版后未重跑浏览器测试）：
  - `pnpm test`：`schema` 5、`core` 122、`react-editor` 4、`psd-import` 4，全部通过。
  - `pnpm typecheck` 全部通过。`create-ydesign` 测试 2 项、`demo-iframe` 测试 3 项通过。升版与文档站整理后，`pnpm lint` 0 error、`pnpm --filter docs typecheck` 通过。
  - `PLAYWRIGHT_CHANNEL=chrome pnpm --filter demo test:compat`：35 项通过，覆盖同页多编辑器的尺寸拖动条、标尺明暗、标尺光标与参考线、形状面板与图形工具栏、完整布局下的工具折叠、图片组工具、实例级主题、改属性时工具栏不重建、「更多」弹层保持打开、侧栏不重渲染、拖动与绘制元素、标尺与参考线、消除笔、多页往返、Store 方法、`change` 通知、PSD 载入、本地草稿恢复、初始海报、裁剪完成与取消、单个文字和文字组的工具栏、实例级 `toolbars` 隔离、滤镜和 `PagesTimeline` 新增页。
  - `PLAYWRIGHT_CHANNEL=chrome pnpm --filter demo-v2 test:browser`：123 项通过。
  - 六套脚手架模板用本地打包的 `schema`、`core`、`react-editor` 安装并构建成功，浏览器打开后画布和工具栏正常、无报错。这是手工验证，没有加入自动测试。npm 上的 `latest` 仍是旧版（查询时约 `core@0.4.4`、`react-editor@0.8.2`、`create-ydesign@0.2.0`；`schema` 未见已发布版本），正式包发布前，直接用脚手架生成的项目不可用。
  - 发布前须重做打包演练，不能只看仓库内测试：`westures` 在源码中没有直接引用，但 `fabric/extensions` 会导入它，删掉后仓库内测试照常通过，新项目却无法构建。
- **未验证**：
  - 升到 1.0.0 / 主题删减之后的浏览器回归（`demo test:compat`、`demo-v2 test:browser`）。
  - 消除笔的服务端修复请求。
  - 登录后的云端保存、上传和远程模板。
- **已知缺口**：界面缺口见 [React Editor UI 架构](./react-editor-ui.md#已知缺口)。线上无旧版设计稿，v1.0.0 按全新版本推进，不再考虑旧格式兼容。图形内文字、节点编辑、钢笔留到 1.0 之后。
- **待决**：仓库公开地址不一致——git remote 与文档站用 `yitu-design/react-fabric-editor`，`packages/react-editor` / `packages/psd-import` 的 `package.json` 仍写 `liaojunhao/react-fabric-editor`（会显示在 npm 页面）。发布前需确认以哪个为准并统一。
- **下一项最小任务**：
  1. 确认并统一仓库地址（见上）。
  2. 重跑浏览器测试：`PLAYWRIGHT_CHANNEL=chrome pnpm --filter demo test:compat` 与 `pnpm --filter demo-v2 test:browser`。
  3. 按顺序发布到 npm：`schema` → `core` → `react-editor`（`pnpm run version` 已消费完 changeset；正式发布用 `pnpm release`），再单独发布 `create-ydesign@0.2.1`。发版步骤见 [`.changeset/README.md`](../../.changeset/README.md)。
- **回退点**：界面切换前的提交 `85a7ffe`。v2 文件不能导出为旧 Fabric JSON，旧界面也打不开 v2 文件。
- **优先阅读**：[React Editor UI 架构](./react-editor-ui.md)、[Core API](../../packages/core/README.md)、[文档格式](./document-schema.md)、[Schema 包](../../packages/schema/README.md)、[开发文档站](../../apps/docs)。

每次推进后更新上面的记录。只在验收通过后勾选下方任务；失败、未跑或仅做过代码阅读要分开写。交接时附上以下信息，不要求下一个人翻查对话：

```text
日期 / 阶段与任务编号 / 关联提交：
本次变更、涉及文件、当前唯一写入方：
已验证行为、命令或人工步骤、实际结果与证据：
未通过或未验证的场景、待决事项：
默认入口是否改变、回退步骤与数据兼容风险：
下一项最小任务及起读文件：
```

## 执行规则

按 P0 至 P5 顺序推进。每个编号对应一项可单独审查的改动，先保留旧默认行为，再用显式选择的新路径验证。某阶段未通过，不把它设为默认。旧 API 的可用性与旧数据能否重载分别验收。

新旧路径按实例或明确的功能边界选择，不能让同一操作写入两套历史。回退前保留原始输入和最后一次验证可重载的兼容快照；无法无损降级时保留新数据副本并阻止覆盖，不把重新加载旧快照当作无损回退。

## P0 固定兼容基线

> 历史记录。P0 验收的是旧入口。默认界面切到 v2 后，浏览器测试已改写为 v2 用例，下面的用例数量、`VITE_STRICT_COMPAT` 严格模式和 4 项已知缺陷都只对应旧实现，不再作为待办。

**前置**：使用未切换的旧入口。参照 [Core 公共导出](../../packages/core/src/index.ts)、[React 子路径导出](../../packages/react-editor/package.json) 和 [Store](../../packages/react-editor/src/store/store.ts)。

- [x] **P0.1 三种输出基线**：分别保存并重载下列样例，记录输入、调用顺序、实际输出和允许变化的生成字段。未切页先编辑当前页，确保保存读到了最后一次修改。
  - `store.toJSON()`：仅当前页的 Fabric JSON，不包 `pages[]`。[JS 模板](../../packages/create-ydesign/template-react-editor/src/project.ts) 和 [TS 模板](../../packages/create-ydesign/template-react-editor-ts/src/project.ts) 仍能组合 `width`、`height`、`thumb` 并读取旧服务端 `content`。
  - `store.toDocumentJSON()`：多页工程，保留页面顺序、活动页、尺寸、背景、字体、单位、DPI 和 `custom`；页记录不带 `name`、`thumbnail`。核对无编辑器或无页时的 `null` 分支。
  - `store.toDraftJSON()`：在多页数据上保留 `pages[].name` 与 `thumbnail`；旧 `thumb` 输入可读。恢复后活动页与缩略图不能串页。
- [x] **P0.2 输入样例**：覆盖单页 `objects[]`、多页 `pages[]`、旧 `kind: 'ydesign-document'` 与 `scenes[]`、缺少 `workarea` 的空白页、[PSD 导入产物](../../packages/psd-import/src/psd-to-json.ts)。分别验证 `loadJSON` 的 `replace`、`append`、`replace-page`，检查追加页 ID 不冲突、指定页替换不损坏其他页、字体合并和激活策略。
- [x] **P0.3 旧调用方基线**：保留 `@ydesign/react-editor/model/store` 的 `createStore`、`store.on('change')`、组件 `store` 入参和现有导出路径。记录 [证件照排版](../../apps/demo/src/sections/idphoto-panel.tsx) 对 `Rect`、`Group`、`customCanvas` 和工作区事件的依赖；这些使用方需留在 Fabric 兼容路径，直至有替代命令。
- [x] **P0.4 外部行为记录**：在 [Demo](../../apps/demo/src/project.ts) 记录切页、补缩略图和恢复草稿的保存时机；在 [iframe bridge](../../apps/demo-iframe/src/bridge.ts) 记录 `jsonLoad` 初始化、`change` 的 `json`、`publish` 的 PNG `dataURL` 和 `json`，以及多页优先、单页回退的顺序。

### P0 验收记录

以上勾选代表已采集可重放的基线，不代表所有预期行为都已通过。测试通过 [Demo 的 Vitest 配置](../../apps/demo/vitest.config.ts) 挂载构建后的 React Workspace 和真实 Fabric 画布。首次安装工作区依赖后，在仓库根执行：

```sh
pnpm build:libs
pnpm test
PLAYWRIGHT_CHANNEL=chrome pnpm --filter demo test:compat
# 严格模式：将已知缺陷当普通断言执行，未修复时返回非零。
VITE_STRICT_COMPAT=1 PLAYWRIGHT_CHANNEL=chrome pnpm --filter demo test:compat
pnpm --filter demo typecheck
```

本机使用 Chrome 159、Vitest 4.1.12。没有系统 Chrome 时可运行 `pnpm --filter demo exec playwright install chromium`，再省略 `PLAYWRIGHT_CHANNEL=chrome`。SDK 源码变化后重新构建，避免误测旧 `dist`。

- **保存与导入**：两页样例从 B 页开始，将矩形 `left` 从 10 改为 73，分别经过三种输出、JSON 字符串往返和 `loadJSON`。有效裁剪框下三种输出均保留最后编辑；单页重建页 ID，工程省略页名和缩略图，草稿保留封面 `thumb` 与正文 PNG。追加页仅断言 ID 唯一，缩略图不比较逐字节内容。旧 `scenes`、空白页补工作区、追加插入位置与激活策略、字体合并开关、非活动页替换均通过。
- **PSD**：两套测试共用[现场生成的文字 PSD](../../packages/psd-import/tests/minimal-psd.ts)。浏览器验证转换、导入、保存和重载，保留 200×100 工作区、活动页 ID 和 `ArialMT` 24 号文本。
- **调用方**：原生分组、尺寸事件、`change` 去重与解绑通过。Demo 切页及补图期间不落盘，800ms 后可恢复新活动页。iframe `jsonLoad`、历史初始化、`publish` 的 PNG 与多页优先、无页回退单页通过。脚手架与证件照仅覆盖所依赖的 SDK 调用，不包括远程上传或完整页面操作。

**未通过，不作为兼容规范**：前四项在浏览器中用 `[P0 缺陷]` 标记，默认以 `it.fails` 执行而非跳过。修复时先用严格模式确认预期，再移除对应标记。

- [ ] 文档转换（已删除） 将不存在的裁剪框输出为 `{}`，重新加载时非活动页补缩略图会触发 Fabric `clipPath._set is not a function`。
- [ ] [Store](../../packages/react-editor/src/store/store.ts) 的 `_loadJSONReplace` 未恢复 `custom`，首次加载再导出得到 `null`。
- [ ] `_loadTemplateData` 按活动页字体覆盖文档字体，仅非活动页使用的 `Arial` 从 `fonts` 中消失。
- [ ] [iframe bridge](../../apps/demo-iframe/src/bridge.ts) 仅跟踪 `store.objects` 引用。编辑后镜像已有 `left: 42`，宿主在 2 秒内未收到 `change`。
- [ ] Core、React Editor、PSD 源码类型检查通过，但 `pnpm build:libs` 退出码为 0 时仍报 `TS2742`：[布局组件](../../packages/react-editor/src/app.tsx) 与 [NavBarGroup](../../packages/react-editor/src/toolbar/toolbar.tsx) 的 styled-components 导出类型无法生成可移植声明。缺少 `dist/app.d.ts` 和 `dist/toolbar/toolbar.d.ts`，Demo 类型检查报 `TS7016`。

**回退**：本阶段只加基线，不切换运行路径。遇到不一致，保留原始样例并定位生产者，不修改旧输出让测试通过。

## P1 在 Core 内建立数据同步、插件和渲染协议

**前置**：P0 的旧输入、输出和公开入口可复查。起点是 公共类型（已删除）、文档层（已删除）、Editor（已删除）、State（已删除） 和 [EventManager](../../packages/core/src/event-manager.ts)。

- [x] **P1.1 数据协议**：新增与 Fabric 无关的版本化文档，先覆盖页、矩形、组和必要资源引用。明确坐标原点、角度方向与中心、父子坐标、宽高与缩放、翻转、裁剪坐标和文本单位。用可计算的输入和期望值固定规则。
- [x] **P1.2 边界转换**：旧读入器将 `workarea` 映射为页面属性；旧写出器按 P0 契约还原，不在原对象上修改。未知字段、未知元素保留并标记，不能安全处理的版本明确拒绝且不改变当前文档。新格式通过显式入口选择。
- [x] **P1.3 统一读写**：通过 `getState()` 和 `subscribe` 提供实例级快照及选择器订阅；通过 `commands` 发起写入，事务负责批量提交或回滚，`on` 通知副作用。区分文档、会话和预览。旧 setter 只做兼容，不让 Core 依赖 MST。
- [x] **P1.4 插件运行时**：在 `plugin/` 实现 `definePlugin`、注册和清理，在 `plugins/` 放最小历史插件及默认组合。验证 `plugins` 追加、`defaultPlugins` 单项配置和全关、依赖缺失、循环依赖、命令冲突、安装失败清理与逆序卸载。
- [x] **P1.5 渲染接口与子路径**：在 Core 的 `renderer/types.ts` 定义挂载、全量及增量渲染、选区、视口、尺寸、输入、可选能力和销毁接口。按[包内分层与入口](./README.md#包内分层与入口)设计 `@ydesign/core/headless`，不得通过根入口或默认插件间接导入 Fabric。

**验收证据**：无 DOM、不加载 Fabric 的内核测试能修改和序列化纯文档；开启历史插件可撤销，关闭后仍能更新状态和通知。未变化的快照引用稳定，取消订阅后不再回调。批量失败不产生部分写入。P0 的旧入口仍可构建，未知数据不会被静默删除。

**回退**：保持新入口未启用，继续使用旧读写器和原始工程。若版本转换有损，停止写回。

## P2 用矩形验证默认 Fabric 和自定义 Renderer

**前置**：P1 协议可独立运行。对照 ObjectsHandler（已删除）、EventHandler（已删除）、[AnglePicker](../../packages/react-editor/src/toolbar/angle-picker.tsx) 和 CanvasView（已删除）。

- [x] **P2.1 内置与注入**：在 Core 的 `renderer/fabric/` 实现默认 `FabricRenderer` 的矩形渲染。用一个只记录变更并能模拟输入的测试 Renderer 验证注入，无须开发或发布 SVG 引擎。两条路径共用同一套文档、命令、通用插件和选择器。
- [x] **P2.2 两种输入**：工具栏输入角度和指针拖拽共用变换命令。移动按帧预览，结束提交一次，取消恢复初始状态。回写的原生事件不得再次产生用户命令。
- [x] **P2.3 订阅与兼容**：角度读数从实例快照更新，去掉新路径上的手动 `refresh()`。旧命令在新实例中只转发；未支持的工程仍由旧实例打开。

**验收证据**：Fabric 在浏览器中验证实际交互和画面；测试 Renderer 模拟相同输入，断言收到的增量更新、文档、选区、变更通知和历史计数。浮点坐标采用 P1 定义的容差。测试实现不承担视觉一致性验收。

1. 单选矩形输入 `-90°`，确认显示和规范化角度一致、中心不动。锁定旋转后重试，文档和历史不变。
2. 多选两个初始角度不同的矩形，绕共同中心旋转；相对角度保持，工具栏显示整体角度。
3. 连续拖动后松手，只有一次提交、一条历史、一次文档变更通知；拖动期间图层列表引用稳定。撤销和重做分别恢复起点和终点。
4. 再次拖动后取消，或在预览时卸载，不能留下历史、迟到写入或其他实例的选区变化。

**回退**：关闭矩形试验入口，用 P0 可读快照重新打开旧实例。不要在同一活动画布上同时安装两套事件处理器。

## P3 按依赖迁移插件与多页历史

**前置**：P2 的 Fabric 交互和自定义 Renderer 注入验证通过。按[职责索引](./README.md#handler-迁移索引)拆分 [Handler](../../packages/core/src/handlers)，对照 文档时间线（已删除）、页内历史（已删除） 和 [MST 协调逻辑](../../packages/react-editor/src/store/store.ts)。

- [x] **P3.1 通用编辑**：迁移选择、变换、组合、锁定、图层、对齐、视口和快捷键。校验组与叶子选区、隐藏和图层排序；辅助对象不参与用户图层索引。
- [x] **P3.2 页面和历史**：统一页面增删、移动、替换与元素操作的时间线。切页前处理裁剪和暂态，复原时按目标页 ID 恢复。一次批量编辑只记一项，撤销后新编辑清空重做分支。
- [x] **P3.3 通用与专用插件**：先迁移文本及图片。裁剪、滤镜、描边、消除笔可声明 `renderer: 'fabric'`，保留原生实现；只把文档参数与提交逻辑接入统一写入路径。保留局部文字样式、字体资源和裁剪原图。其他引擎可提供替代插件或禁用功能，不用空值覆盖未知效果。
- [x] **P3.4 辅助绘制与导出**：迁移标尺、吸附、参考线、尺寸控件、缩略图和图像导出；区分普通设计内容与不应导出的交互覆盖层。

**验收证据**：补齐以下跨模块回归，不能只看单个 Handler 是否能调用。

- 在 A 页改字再删 A 页：第一次撤销恢复 A 页，第二次撤销改字。另测先删 B 页再改 A 页：先撤改字再恢复 B 页。按相反方向重做，检查页顺序、内容和当前页。
- 在 A 页裁剪中切到 B 页，再回 A 页，原图未丢失，选区不串页。切页和补缩略图期间不误写空白草稿；切页结束后保存新的 `activePageId`，不增加文档历史。
- 选中文本局部样式时读取选区首字符颜色，无局部样式时回退整体填充。导出多页后恢复原活动页；参考线不触发保存或进入导出。

**回退**：按插件批次退回兼容实现；页面与历史必须一起退回。不同历史格式不能混用，无法恢复旧栈时明确告知历史重置并保留工程副本。

## P4 迁移 React 绑定与实例主题

**前置**：P3 对应命令和选择器可用。起点是 WorkspaceCanvas（已删除）、选区 Hooks（已删除）、[SidePanel](../../packages/react-editor/src/side-panel/side-panel.tsx)、[Toolbar](../../packages/react-editor/src/toolbar/toolbar.tsx) 和 [主题模块](../../packages/react-editor/src/theme/themes.ts)。

- [x] **P4.1 包内 React 绑定**：在 `@ydesign/react-editor` 内提供实例级 Provider 和 `@ydesign/react-editor/hooks` 子路径，Workspace 只提供挂载容器。把角度、图层、文本和图片等控件迁至命令及选择器，移除新路径里的全局 `canvasView`、原生访问和强制刷新。
- [x] **P4.2 UI 扩展**：验证 Section 排序、替换、移除与默认面板回退；工具栏 Slots 支持默认、隐藏和替换。公开可复用的基础控件，保留旧 `store`、`sections` 和 `components` 的迁移入口。
- [x] **P4.3 主题**：在编辑器根节点应用预设、亮暗模式、`--yd-*` 变量和稳定选择器。检查 [CSS](../../packages/react-editor/src/styles/globals.css) 对宿主的影响，让 Portal 继承对应实例主题，单独同步选框和控制点样式。

**验收证据**：同页挂载两个不同主题和配置的实例，分别打开弹层、选择、快捷键撤销和切换主题。卸载一个再挂载，另一个状态不变，无重复监听；宿主 `html` 的类、变量和外部表单样式不变。窄屏与桌面均能访问自定义面板。换肤不改变文档或历史。

**回退**：按组件恢复旧 UI 入口和旧样式；保持编辑命令的唯一写入路径，不重新接入第二个可写 Store。

## P5 切换默认入口与旧 API 退场

**前置**：P0–P4 有可复核的通过记录。核对 [根脚本](../../package.json)、[Core 包](../../packages/core/package.json)、[React 包](../../packages/react-editor/package.json) 与 [发布说明](../../.changeset/README.md)。

- [x] **P5.1 发布前验证**：用独立消费项目验证 `@ydesign/core` 默认创建 Fabric 和内置插件，也能接收自定义 `renderer`。再从 `@ydesign/core/headless` 注入测试 Renderer，仅使用通用插件，检查构建产物、运行时依赖图与类型声明均不引入 Fabric。核对子路径和旧入口均可解析。Fabric 仍是 Core 的安装依赖，本轮不要求从安装树中移除。
- [x] **P5.2 集成回归**：重跑 P0 样例，验证 Demo、iframe、JS/TS 脚手架、PSD 和证件照路径。对单页、工程、草稿分别做旧读新写再旧读，记录无法无损降级的功能。
- [x] **P5.3 切换与弃用**（默认入口已切换；经用户确认不保留 React 侧兼容层，`@ydesign/core/legacy` 已于 2026-12-25 经用户确认删除）：附迁移示例和旧入口映射，先切默认实现并保留显式旧入口。另行确认弃用版本、窗口、剩余调用方和回退条件后才能移除。不得在同一次切换中删除兼容层。

**验收证据**：归档构建结果、消费者依赖检查、旧工程往返记录和回退演练。当前仓库已有 `pnpm typecheck`、`pnpm build:libs`、`pnpm --filter @ydesign/psd-import test`；它们分别检查类型、当前库构建和 PSD 转换，不代替 Renderer 注入、浏览器或消费者验收。新增脚本在实际落地后再记录。

**回退**：恢复原默认入口或上一兼容版本，复查 P0 样例。保留转换前后工程副本，确认旧读入器可安全处理后再恢复写入。

## 最新落地成果与独立验证（v2 插件化 + `apps/demo-v2`）

在 P0–P5.2 全部落绿后，进一步完成了旧版 Fabric Handler 插件化、全视口工作区兼容、快捷键体系与独立 v2 验证应用：

1. **Fabric Handler 全面插件化（`renderer: 'fabric'`）**
   - 新增 [`defineFabricPlugin`](../../packages/core/src/renderer/fabric/fabric-plugin.ts) 与共享运行时 [`getOrCreateFabricHandlerRuntime`](../../packages/core/src/plugins/fabric/runtime.ts)，支持在 `FabricRenderer` 挂载后按需接入和卸载底层 Fabric 能力。
   - 将旧版 19 个 Fabric Handler 封装为独立可插拔插件（[`packages/core/src/plugins/fabric/handlers.ts`](../../packages/core/src/plugins/fabric/handlers.ts)），提供 `createWorkareaPlugin`、`createRulerPlugin`（自动 `enable/disable`）、`createGuidelinesPlugin`、`createImageStrokePlugin`、`createImageFiltersPlugin` 以及组合工厂 `createFabricHandlerPlugins`。
2. **全视口 `workarea` 模式与图片效果渲染**
   - `FabricRenderer` 新增 `getContainer()` 与 `ImageElement` 异步加载（`FabricImage.fromURL`），支持 `stroke`/`strokeWidth` 描边与 `Grayscale`/`Sepia`/`Blur` 滤镜渲染。
   - `FabricRenderer.render(page)` 自动识别 `id === 'workarea'` 画板对象：保留全视口透明画布（承接外缘标尺与灰底工作区框选），仅将 `page.width`/`height`/`background` 同步到居中 `workarea` 并置底。
3. **默认快捷键插件（`hotkeys`）与编辑命令补齐**
   - [`packages/core/src/plugins/editing.ts`](../../packages/core/src/plugins/editing.ts) 新增 `selectAll`、`addImage` 命令。
   - [`packages/core/src/plugins/hotkeys.ts`](../../packages/core/src/plugins/hotkeys.ts) 新增 `createHotkeysPlugin()`，通过 `defaultPlugins` 默认启用（支持 `defaultPlugins: { hotkeys: false }` 关闭），完整快捷键与自定义方式见 [`packages/core/README.md`](../../packages/core/README.md)。文字输入控件聚焦或正在裁剪图片时不响应。
4. **独立 v2 验证应用（`apps/demo-v2`）**
   - 运行命令：`pnpm dev:v2`（端口 `5175`），**零 MobX / MST 依赖**，完全基于 `@ydesign/core` + `@ydesign/react-editor/hooks` + `EditorThemeScope` 构建。
   - 覆盖全视口 `workarea` + 外缘标尺、矩形/图片添加、图片描边与滤镜固定高度工具条、多页与图层管理、实例级亮暗主题切换以及侧边栏插件热插拔开关。
5. **Fabric 7.4.0 升级与交互插件重构**
   - `fabric` 从 `6.9.1` 升级至 **`7.4.0`**，并适配 Fabric 6 → 7 的变更 API（`WorkareaHandler` / `ZoomHandler` / `InpaintHandler` / `text-toolbar`）。
   - `createWorkareaPlugin` 默认从当前活动页同步 `width` / `height` / `background`（支持侧边栏实时改画布尺寸并同步 `canvas.clipPath` 与 `workareaHandler.auto()`）；`createResizePlugin`（四边拖拽）与 `createCustomPlugin`（Shift 10° 吸附旋转）已在 `demo-v2` 默认启用。
   - `FabricRenderer` 创建画布时打开 `controlsAboveOverlay`。画板 `clipPath` 继续裁掉工作区外的元素内容，选框和控制点画在裁剪之后，元素拖出画板后仍能看见外框并拖回来。
   - `createCustomPlugin` 在指针悬停到未选中元素上时绘制与选框同色的外框，不显示控制点；移开、按下开始变换或对象已被选中时不重复绘制。画板、参考线和背景层不参与。蒙版图片按包围盒高亮，直线即使选中时不画边框，悬停时仍给出外框。旧版 `EventHandler` 不再在主画布上临时描边，避免与这层高亮叠画。
   - `createImageCropPlugin` 改为基于官方 `fabric/extensions` 的 `createImageCroppingControls()` 与原地 ghost 渲染 / `cropPanMoveHandler` 生命周期实现，裁剪态通过 `OverlayState.croppingElementId` 同步给 React 工具栏，并支持 `resetImageCrop`；裁剪控件不再硬编码紫色，统一读取 `CustomHandler` 导出的 `DEFAULT_CONTROL_THEME` / 运行时 `InteractiveFabricObject.ownDefaults`（默认主色 `#3782F7`），与普通选框、多选虚线框风格保持一致。
6. **对齐、多选 `ActiveSelection` 与拖动性能修复**
   - `FabricRenderer` 以文档模型为唯一事实来源：创建、更新、图片加载完成都走 `syncObject`，用户交互只经 `readTransforms` 读回。几何约定集中在 [`models/geometry.ts`](../../packages/core/src/models/geometry.ts)：中心为 `(x + width/2, y + height/2)`，视觉尺寸为 `width*|scaleX| × height*|scaleY|`，斜切顺序与 Fabric 一致（先 `skewY` 再 `skewX` 再缩放），不含描边。早先用 `getScaledWidth()` / `getScaledHeight()` 读写的做法会计入描边，并导致缩放松手后二次放大，已废弃。
   - 应用补丁前先拆开 `ActiveSelection`，之后按 `selectedIds` 重建；多选回写直接使用子对象的 `calcTransformMatrix()`（Fabric 7 已包含选区变换，早先再乘一次选区矩阵会让坐标重复变换）。
   - 图片先以占位对象同步进入画布，加载后原地替换像素，图层顺序、选中、加载期间的修改与删除均与普通元素一致。
   - `FabricRenderer` 将 `object:moving` / `object:scaling` / `object:rotating` 的 `transform:preview` 改为 `requestAnimationFrame` 每帧合并；`GuidelinesHandler` 默认吸附阈值收紧为 `snapThreshold: 4`（`showThreshold: 8`）并避免禁用态或 `mouse:up` 触发多余重绘。
   - 修复上述重绘优化引入的两处回归：松手后智能参考线残留、旋转时角度标签叠成一串。角度标签此前隐式依赖 `GuidelinesHandler` 每帧清空 `contextTop`。现约定：任何插件在 `contextTop` 上绘制后都设置 `canvas.contextTopDirty = true`，由 Fabric 在下一次渲染前统一清空，插件之间互不依赖。
7. **编辑命令与视口补齐**
   - `editing` 插件：`alignSelection`（六向，按旋转/缩放/斜切后的包围盒）、`distributeSelection`、`arrangeSelection`、`duplicateSelection`、`deleteSelection`、`setSelectionOpacity`；解组会把组的位移、缩放、旋转、翻转、斜切、透明度折算到子元素。
   - 新增 [`viewport` 插件](../../packages/core/src/plugins/viewport.ts)：`setZoom` / `zoomIn` / `zoomOut` / `zoomToFit` / `zoomToActualSize`，与渲染器无关；画布侧的视口变化统一回报到 `session.viewport`。
   - `transaction(fn, { mergeKey })`：短时间内相同 `mergeKey` 的提交合并为一条历史（如拖动透明度滑杆）。
   - `demo-v2` 新增位置面板、透明度、复制与底部缩放条，组件只依赖公开 hooks。图层列表最上层在前（文档 `children` 仍为自下而上），已到顶/到底时对应的图层按钮禁用。
8. **最新验证基线**
  - 真实浏览器集成测试 [`apps/demo-v2/tests`](../../apps/demo-v2/tests)（123 个用例，`pnpm --filter demo-v2 test:browser`，默认使用本机 Chrome，可用 `PLAYWRIGHT_CHANNEL` 指定）：用真实鼠标事件操作画布，断言文档几何与画布几何一致；并挂载真实 `App` 点击 UI。
  - 命令层集成测试 [`packages/core/src/__tests__/v2-e2e-integration.test.ts`](../../packages/core/src/__tests__/v2-e2e-integration.test.ts)（覆盖添加矩形/图片 → 全选 → 组合/解组 → 图片描边/滤镜 → 撤销/重做 → 多页切换及 `window.keydown` 快捷键；不挂载画布）。
  - `pnpm build:libs`、`pnpm test`（135/135 通过：`core` 121 + `react-editor` 10 + `psd-import` 4）、`typecheck`（`core` / `react-editor` / `psd-import` / `demo-v2`）与 `pnpm --filter demo-v2 build` 全部通过；`packages/core/dist/headless.js` 与 `headless.d.ts` 零 `fabric` 静态引用。

9. **页面背景：纯色透明度、渐变与棋盘格底纹**
   - 填充与背景统一为 `Paint`（[`models/paint.ts`](../../packages/core/src/models/paint.ts)）：纯色字符串或 `GradientPaint`（线性角度约定为方向向量角，0° 左→右、90° 上→下）；`normalizePaint` 统一模型/旧 Fabric 序列化两种输入，`toLegacyPaint` 负责旧格式导出，`paintHasAlpha` 判断是否需要底纹。
   - `updatePage({ background })` 接受完整 `Paint` 并可带 `mergeKey`（背景透明度/角度滑杆连续调整合并为一条历史）；矩形描边支持渐变，图片描边只接受纯色。
   - 渲染：画板模式下渐变写入 `workarea.fill`；非画板模式下百分比坐标的渐变不能直接用作画布 `backgroundColor`（Fabric 不按画布尺寸换算坐标，只在左上小区域渐变），改由页面尺寸的底色层承接。含透明成分时额外铺棋盘格底纹（`Pattern` 矩形，`excludeFromExport` 排除 JSON/SVG，导出位图时由自定义 `render` 跳过）。仅改背景不会重置缩放和位置，页面尺寸变化才重新适配。
   - `demo-v2` 新增背景控件：纯色/渐变切换、背景透明度滑杆（含一键透明）、渐变类型、起止色与各自透明度、角度；均只依赖公开 hooks 与 `updatePage` 命令。

10. **滚轮与快捷键对齐旧版**
   - 分工：渲染器只上报 `wheel` 输入（事件 `input:wheel`），缩放与平移规则集中在 `viewport` 插件，不依赖 Fabric；快捷键是“组合键 → 命令”的映射表。
   - 与旧版一致：`⌘/Ctrl` + 滚轮缩放（`0.999 ** deltaY`）、范围 10%～300%、以画布中心缩放、页面能完整显示时自动居中；页面超出可视区域时滚轮才平移，页面边缘不越过画布中线。
   - 与旧版的差异：到达边界时停在边界上，且两个方向独立判断（旧版任一方向越界则整次不动）；快捷键监听 `window`，不要求画布先获得焦点；连续方向键在 500ms 内合并为一条历史。
   - 旧版 `EventHandler` 遇到已处理的滚轮事件会跳过，两者同时启用不会重复缩放。

11. **翻转与图形样式**
   - `flipSelection('horizontal' | 'vertical')`：单选原地翻转，多选以选区中心整体镜像，锁定元素不参与。
   - `setSelectionStyle(patch)`：填充、描边、虚线、圆角、投影。各元素支持的样式登记在 [`models/style.ts`](../../packages/core/src/models/style.ts)，命令与 UI 共用。
   - 虚线单位为描边宽度的倍数（旧版为固定像素，描边较粗时几乎看不出间隔）；导入导出旧格式时自动换算。投影不随元素缩放；拖动缩放时圆角保持文档数值。
   - 后续图形类型的规划见 [shape-tools.md](./shape-tools.md)。

12. **统一 `shape` 模型与原生渲染（图形工具第 1 期）**
   - 文档模型新增 `ShapeElement`（`type: 'shape'` + `geometry: ellipse | polygon | star | path`），纯几何函数与内置预设在 [`models/shapes.ts`](../../packages/core/src/models/shapes.ts)。
   - `FabricRenderer` 按 `geometry.kind` 映射到 Fabric 原生类（`Ellipse` / `Polygon` / `Path`），并保持尺寸与文档 `width/height` 严格同步。
   - 旧格式的 `circle` / `ellipse` / `triangle` / `polygon` / `polyline` / `path` 可导入为 `shape`，换算规则见第 13 条；新增 `addShape` / `replaceShape` 命令及 demo 形状面板。

13. **导入导出**
   - 命令：`exportJSON` / `importJSON` / `exportImage` / `exportSVG`（后两者为异步）。v2 JSON 是唯一的存储格式；图片、SVG 只是输出，不能读回为可编辑元素。
   - 图片与 SVG 在独立的离屏 `StaticCanvas` 上绘制，不改动编辑画布，因此可用 `pageId` 导出任意页，也不会带上选区、画板、棋盘格。
   - 导出前等待全部图片加载；有图片加载失败时中止并报错，传 `ignoreMissingImages: true` 可用灰色占位继续。JPEG 自动铺白底。
   - 导出时关闭叶子对象的缓存：Fabric 的缓存有尺寸上限，大倍率下会先画小图再放大而发糊。半透明或带投影的组仍保留缓存，以保证效果正确，这类组在大倍率下仍可能偏软。
   - 旧格式导入（`models/legacy-converter.ts`，已删除）按 Fabric 的约定换算：类型名大小写均可（Fabric 6+ 序列化为 `Rect`）；`left/top` 是含描边外框上原点的位置，需经中心点换算；组内坐标以组中心为原点；缩放折算进宽高、描边和圆角。早先直接把 `left/top` 赋给 `x/y`，且只识别小写类型，真实旧文件会错位或整个元素不显示。
   - 限制：未裁剪过的图片在 v2 中不记录源图像素尺寸，导出为旧格式时以显示尺寸代替，旧编辑器打开后可能只显示图片的一部分；未知类型尚不渲染，导出时会在控制台列出。斜切见第 24 条。

14. **图形参数、直线与拖拽绘制（图形工具第 2 期）**
   - `shape` 命令从 `editing` 移到独立的 `shapes` 插件（默认启用），新增 `updateShapeGeometry`、`addLine`、`swapLineMarkers`；样式新增 `strokeCap`、`strokeJoin`、`startMarker`、`endMarker`。
   - 新增 `line` 元素（直线、箭头）：拖动端点编辑，Shift 吸附 45°。旧格式 `Line` 可导入；导出旧格式时端点样式存放在 `ydesignLine`，旧编辑器只显示线身。
   - 新增 Fabric 插件 `createShapeControlsPlugin`（圆角、星形内径控制点）与 `createDrawPlugin`（拖拽绘制），均需显式传入 `plugins`。
   - 参数控制点使用动作名 `ydesign:param`，渲染器据此跳过几何回写，避免一次拖动产生两条历史。
   - 设计与后续分期见 [shape-tools.md](./shape-tools.md)；大尺寸导出方案见 [large-export.md](./large-export.md)。

15. **大尺寸导出第 1 步与文字渲染**
   - 导出模型新增 [`models/export.ts`](../../packages/core/src/models/export.ts)：支持按物理尺寸 + DPI（`cm`/`mm`/`in`/`px`）换算像素、按单边与总像素面积评估预算、`inspectExport` 命令返回预估内存与低分辨率图片提示；`ImageElement` 新增可选 `originalSrc` 字段，导出时自动替换预览图并按比例换算裁剪框。
   - 补齐 `TextElement` 渲染与双击原地编辑：`FabricRenderer` 映射为 Fabric 原生 `Textbox`，退出编辑自动通过 `text:commit` 写回文档并记录历史；新增 `addText` 命令与基础排版字段（`fontWeight` / `fontStyle` / `underline` / `linethrough` / `charSpacing` / 描边），位图与 SVG 导出均已包含文字。

16. **文字编辑**
   - **数据格式**：`styles` 改为与引擎无关的位置范围 `[{ start, end, style }]`（按字计数，换行符算一个，自动换行不影响），只记录与整体不同的属性。旧格式与开发阶段的 v2 文档读入时自动转换，导出旧格式时换回 Fabric 的数组格式，局部渐变一并换算。新增 `splitByGrapheme`：新建默认 `true`；旧文件缺省按 `false`、缺省行高按 Fabric 的 1.16 读入。
   - **自动换行**：关闭时空格处也不断行（沿用旧版 `CustomHandler` 的规则）。该规则固定在渲染器内，不再依赖是否安装插件。
   - **尺寸**：文字高度由 `Renderer.measureText` 在事务提交前测量并写入同一条历史，保持左上角不动（含旋转）。字体加载完成后自动重排，以 `source: 'layout'` 提交，不进入历史。
   - **缩放**：四角只能等比缩放，字号（含局部字号）与宽度同步变化；左右边只改宽度；去掉上下控制点，含文字的多选也只保留四角。解组同样折算字号。
   - **编辑**：输入实时写回文档，连续输入合并为一条历史；输入法组字完成后才写回。编辑中撤销、重做会恢复光标并保持编辑状态。清空后退出会删除元素。编辑状态见 `session.overlay.textEditing`。
   - **导出**：导出前等待字体加载；补上 Fabric 缺失的局部渐变 SVG 定义。
   - **已知限制**：只有光标、没有选区时设置样式会作用于整段文字，与旧版一致；非等比缩放的组解组后，文字保留 `scaleX / scaleY`。
17. **修正大尺寸导出第 1 步**
   - 目标尺寸与页面比例不同时，此前报告的高度与实际图片不符，现在统一为目标范围内等比缩放。
   - 原图未加载时不再用预览图代替判断，改为列入 `unverifiedImages`；裁剪后的原图只计算裁剪框内像素。
   - DPI 写入 PNG / JPEG 元数据；单边默认上限由 16384 调整为 32767，面积上限不变。

18. **字体加载与选择**
   - **数据**：文档 `fonts` 是唯一依据，支持 `url`（单文件）与 `styles`（多字重、斜体）。业务侧用 `defaultPlugins.fonts.catalog` 提供字体目录，文字（含组内与局部样式）用到时自动写入文档，与触发它的操作同属一条历史；旧文件缺少字体地址时载入即补上。文档已有的同名字体不会被目录覆盖。
   - **加载**：`FabricRenderer` 注册字体但不下载，测量文字时才请求实际用到的字重；完成后重新排版，不进入历史。失败时触发一次 `font:error`，以后备字体显示。
   - **导出**：位图导出前等待字体（最多 6 秒）；SVG 默认内嵌字体文件，`exportSVG({ embedFonts: false })` 只写地址。
   - **扩展点**：插件可用 `ctx.registerNormalizer` 在载入与提交前修正文档；新增文档级变更 `fonts:replace`，自定义渲染器可选实现 `registerFonts` / `loadFont`。
   - **已知限制**：浏览器字体表是页面级的，同一页面的多个编辑器若对同名字体使用不同地址，以最后注册的为准；暂不支持按 `unicode-range` 拆分的字体。

19. **修复 `react-editor` 类型声明**：为导出的 styled-components 布局容器显式标注类型，消除 TS2742；根目录 `pnpm typecheck` 全部通过。

20. **分条导出 PNG**：超出单张画布预算的 PNG 自动分块绘制并流式写入一张图片，支持进度与取消；放大导出时半透明或带投影的组不再发糊；浏览器画不下的 JPEG / WebP 明确报错。编码器见 [`models/png.ts`](../../packages/core/src/models/png.ts)，绘制见 [`export-canvas.ts`](../../packages/core/src/renderer/fabric/export-canvas.ts)，方案与实测见 [large-export.md](./large-export.md)。
21. **文字描边与阴影**
   - **阴影**：`shadow` 是基础元素字段，与矩形、图片等完全共用一份逻辑，经 `setSelectionStyle({ shadow })` 设置、传 `null` 移除；文字工具栏与公共工具栏的投影面板操作的是同一份数据。
   - **描边**：`stroke` / `strokeWidth`（含局部样式）此前已在模型与命令层支持，本次补齐渲染与界面。渲染器固定先画描边、再画填充（Fabric `paintFirst: 'stroke'`）并使用圆角连接：填充盖住描边的内半边，笔画宽度保持不变，可见描边只向字外展开，也不出尖角；导出旧格式时写入相同的 `paintFirst` / `strokeLineJoin`，旧编辑器打开效果一致，读回忽略、由渲染器固定。
   - **缩放**：描边粗细是文档像素（渲染时 `strokeUniform`），等比缩放折算字号时**不**折算粗细，与拖动预览一致；旧文件未开启 `strokeUniform` 时，整体与局部的描边粗细导入时按缩放换算为文档像素。demo 文字工具栏新增「描边」面板（开关、颜色、粗细，与旧版特效面板对应）。
22. **图片蒙版**
   - **数据**：`ImageElement` 新增可选字段 `mask?: ShapeGeometry`，直接复用圆形/椭圆、正多边形、星形与自由路径，零额外几何概念。旧格式导出同时写入 `ydesignMask` 与 Fabric `clipPath`，旧编辑器打开即可看到蒙版；导入优先读 `ydesignMask`，没有时从 `clipPath` 还原。
   - **渲染**：`FabricRenderer` 在图片局部坐标系内创建贴合当前裁剪框的 `clipPath`，图片缩放、旋转、翻转时蒙版自动跟随。无蒙版图片描边使用 Fabric 原生矩形描边；有蒙版时描边沿形状轮廓绘制，完整露在形状外侧；位图、SVG 与放大导出都走同一套描边。
   - **命令与界面**：`shapes` 插件新增 `setImageMask(mask | null)`；demo 图片效果栏新增「蒙版」面板（复用 `ShapeGrid` 与「无蒙版」）。选「圆形」时先调用 `cropSelectedImagesToSquare()` 把图片居中裁成正方形，再套椭圆蒙版，结果是圆；选「椭圆」仍贴合当前包围盒。普通位图与 SVG 导出已验证；放大与分条导出见第 23 条。

23. **蒙版与裁剪、放大导出**
   - **裁剪**：带蒙版的图片进入原地裁剪时，先去掉 `clipPath`，避免半透明原图被蒙版和对象缓存一起切掉。半透明整图完整显示；裁剪框内按当前蒙版高亮，并描出形状轮廓。拖动边框、平移图片，或裁剪中更换、移除蒙版时，形状按当前裁剪框即时重绘。结束时按文档重建 `clipPath`；没有改动、文档未变化时也会恢复蒙版。
   - **导出**：带 `clipPath` 的图片此前直接沿用 Fabric 缓存，放大后边缘发糊，分条导出也未验证。现在与半透明组一样改到与输出同尺寸的图层上绘制，再按蒙版形状裁切；投影和透明度按形状生效。10 倍分条导出的椭圆边缘保持清晰，旋转、翻转、投影和半透明组内的蒙版图片，分条结果与一次绘制一致。

24. **解组斜切**
   - **问题**：组被非等比缩放且子元素带旋转时，合成变换含斜切。旧解组只折算位移、缩放、旋转和翻转，画面会偏。
   - **数据**：`BaseElement` 新增可选 `skewX` / `skewY`（度，缺省 0，为 0 时可省略）。斜切发生在缩放之前，带斜切的叶子元素缩放时保留 `scaleX` / `scaleY`，不折进宽高。
   - **解组**：用与 Fabric 一致的矩阵合成与分解写回子元素；直线仍变换两端点，不引入斜切。对齐、组合包围盒与多选镜像计入斜切。
   - **渲染与导入导出**：渲染器同步并回写斜切；拖动后不会丢掉。v2 JSON 原样保存；旧格式读写 `skewX` / `skewY`，有斜切时不再把缩放折进宽高。画布回写按 Fabric 的分解结果保存为 `skewX`（`skewY` 折算进去）。

25. **文档格式定稿**
   - v1.0.0 的存储格式定为 `schemaVersion: "2.0.0"`。字段清单、缺省值和兼容规则见 [`document-schema.md`](./document-schema.md)。
   - 本次冻结：公共几何（含 `skewX` / `skewY`）、`rect` / `shape` / `line` / `text` / `image` / `group`、`geometry`、`originalSrc`、`crop`、`mask`、已知滤镜、字体与 `custom`。
   - 图形内文字、多边形/星形圆角、节点编辑、布尔运算以后只以新增可选字段加入。矩形和图形的描边位置已作为可选字段加入 `2.1.0`。图片不提供圆角。
   - 往返测试见 [`packages/core/src/__tests__/document-schema.test.ts`](../../packages/core/src/__tests__/document-schema.test.ts)。

26. **默认 React UI 切到 v2**
   - `Store` 改为普通 MobX 类，删除 mobx-state-tree、`CanvasView` 和旧 `WorkspaceCanvas`。侧栏、工具栏和页条改用 Hooks 与命令。
   - core 配合新增：`updatePage` 支持 `unit` / `dpi`、`setFontCatalog` 命令、快捷键的 `isActive` 选项、渲染器可选的 `unmount`。
   - 设计决定与规则见 [react-editor-ui.md](./react-editor-ui.md)。

**v1.0.0 前的已知缺口**：见顶部接手记录。上传和 PSD 由上层应用负责，不是 core 职责。图形内文字、节点编辑与布尔运算可放到之后。本地版本号已升到 1.0.0，正式 npm 发布前还须统一仓库地址、重跑浏览器回归，再按 `schema` → `core` → `react-editor` 发布，并单独发 `create-ydesign@0.2.1`。
