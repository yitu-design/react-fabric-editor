# React Editor UI 架构

说明 `@ydesign/react-editor` 如何与 v2 core 配合，以及改界面时要守住的规则。接入方式见 [包 README](../../packages/react-editor/README.md)，进度见 [迁移路线图](./sdk-migration.md)。

## 分工

- **core**：文档、当前页、选区、视口、历史、命令、插件、渲染、导入导出。
- **react-editor**：布局、侧栏、工具栏、页条、主题、多语言。MobX 只保存界面状态和公共字体目录。
- **宿主应用**：顶栏、云端保存、上传、PSD、证件照和消除笔面板。

```mermaid
flowchart TB
  Host["宿主：顶栏 / 保存 / 上传 / PSD"]
  subgraph ui ["@ydesign/react-editor"]
    Panels["SidePanel / Toolbar / PagesTimeline"]
    Hooks["Hooks"]
    Store["Store：侧栏状态 + 便捷方法"]
    Workspace["Workspace：挂载容器"]
  end
  subgraph core ["@ydesign/core"]
    Commands["commands"]
    Snapshot["快照：document / session / preview / history"]
    Renderer["FabricRenderer"]
  end
  Host -->|"on change / toJSON"| Store
  Panels -->|"写"| Commands
  Store --> Commands
  Commands --> Snapshot
  Snapshot -->|"读"| Hooks
  Hooks --> Panels
  Snapshot -->|"投影"| Renderer
  Workspace -->|"mount"| Renderer
  Renderer -->|"拖拽、输入"| Snapshot
```

## 关键决定

### 保留 createStore，不用 mobx-state-tree

`createStore()` 加 `store={store}` 是对外的接入方式。文档树已经在 core 里，再用 MST 存一份会变成双写，所以 `Store` 只是一个普通类：`openedSidePanel` 是 MobX 字段，`pages`、`selectedElements` 等 getter 直接读 `editor.getState()`。

MobX 不知道 core 何时变化。组件渲染时必须用 Hooks 读取编辑器状态，用 `observer` 读取 `openedSidePanel`。

### 删除 CanvasView

`CanvasView` 用来从活的 Fabric 对象抽取快照，还需要手动 `refresh()`。v2 快照本身就是纯数据，它的职责改由以下部分承担：

| 原职责 | 现在 |
| --- | --- |
| 选区、图层、锁定、样式 | `document` + `session.selectionIds` |
| 组展开后的叶子元素 | `useLeafSelection` |
| 多选整体角度 | `selectSelectionAngle` |
| 拖拽中的几何 | `preview`，经 `usePreviewSelection` 合并 |
| 裁剪状态 | `session.overlay.croppingElementId` |

### store.on('change') 只通知设计内容变化

它转发 core 的 `document:changed`，只保留 `source` 为 `command` 和 `history` 的事件。`load` 是载入，`layout` 是字体加载后的重新排版，两者都不应触发保存。

### 快捷键按实例生效

core 的快捷键监听 `window`。同一页面有多个编辑器时，`Store.bindKeyboard()` 记录最近交互的是哪一个，只有它响应快捷键。因此刚打开页面、尚未点击编辑器时，快捷键不生效。

### 工具栏注册表单独成文件

`config.ts` 和 `toolbar.tsx` 都要用注册表。放在 `toolbar.tsx` 里会形成循环引用，打包后页面白屏。`toolbar/registry.ts` 不能引用包内其他模块。

## 源码入口

| 要改什么 | 看哪里 |
| --- | --- |
| Store 与插件组合 | [`store/store.ts`](../../packages/react-editor/src/store/store.ts) |
| 状态 Hooks | [`hooks/index.tsx`](../../packages/react-editor/src/hooks/index.tsx) |
| 画布挂载 | [`canvas/workspace.tsx`](../../packages/react-editor/src/canvas/workspace.tsx) |
| 工具栏切换 | [`toolbar/toolbar.tsx`](../../packages/react-editor/src/toolbar/toolbar.tsx)、[`toolbar/registry.ts`](../../packages/react-editor/src/toolbar/registry.ts) |
| 侧栏面板 | [`side-panel/side-panel.tsx`](../../packages/react-editor/src/side-panel/side-panel.tsx) |
| 页条 | [`pages/pages.tsx`](../../packages/react-editor/src/pages/pages.tsx) |
| 自动保存示例 | [`apps/demo/src/project.ts`](../../apps/demo/src/project.ts) |

## 改界面时的规则

- 设计内容只通过 `editor.commands` 修改。缺少命令时在 core 里加，不在界面里改 Fabric 对象。
- 不把文档、选区或历史复制到 MobX 或 React state。输入框草稿除外。
- 滑杆等连续输入要合并为一条历史。`setSelectionStyle`、`setSelectionOpacity`、`setTextStyle` 会自动合并，`updatePage` 需要传 `mergeKey`。
- 图层列表和样式控件读已提交的数据。只有显示实时几何的控件使用 `usePreviewSelection`。
- 组内元素和锁定元素的处理放在 core 命令里，工具栏不单独判断。
- `ElementContainer` 用 `react-overflow-list` 折叠工具，须直接放在 flex 容器里。它在 `items` 引用变化时会重新折叠并卸载「更多」，所以引用只能随工具名单或工具宽度变化，改属性时必须保持不变，会随样式出现或消失的工具放在名单后面；不要给它加随宽度变化的 `key`。
- 工具的总宽度不能参与外层布局。画布区容器需要 `min-width: 0`，否则会被撑出屏幕，也不会触发折叠。折叠测试要用完整布局，不能只用固定宽度的容器。
- 订阅范围尽量小：只在点击时用到的数据，在事件里读 `store.activePage`；只要当前页的尺寸或背景，用 `useActivePageValue`。`useActivePage` 会在页内任何元素变化时重渲染。
- 已提交的文档不可变。core 每次提交只替换改动的元素及其所在页面，其余引用不变，历史也直接保存这些引用。不能原地修改 `getState()` 返回的对象。
- 公开函数返回文档类型时显式标注 `@ydesign/core` 导出的类型。靠推断会让声明文件引用本包未依赖的 `@ydesign/schema`，使用者拿到的类型会变成 `any`。`apps/demo-v2/src/commands.types.ts` 负责检查。
- 新增弹层组件时，把 `useThemeScopeAttributes()` 展开到 Portal 根节点，否则弹层不会跟随实例主题。暗色样式用 `dark:`，不要写 `.dark &`。
- 不引用 `@ydesign/core/legacy`。
- 上传、PSD 和云端保存留在宿主应用。

## 已知缺口

- 组内图片不能裁剪或铺满页面，需要先解组。
- `EditorThemeScope` 不支持嵌套，也不改变画布内选框的颜色。标尺会跟随实例明暗。
- `Store` 和 `SidePanel` 还没有用上 `hooks/ui-config.ts` 里的 `resolveSections`、`resolveToolbarSlots`。

正式界面的浏览器测试：[`toolbar.browser.test.tsx`](../../apps/demo/tests/toolbar.browser.test.tsx) 覆盖工具栏、图片组、折叠、重渲染和实例主题，[`interactions.browser.test.tsx`](../../apps/demo/tests/interactions.browser.test.tsx) 覆盖拖动、绘制和消除笔。
