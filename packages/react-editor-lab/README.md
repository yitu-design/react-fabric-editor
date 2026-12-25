# React 编辑器实验包

只验证一条链路：宿主创建 `store`，把它传给独立组件，组件分别订阅界面和设计稿，宿主监听已提交的编辑。包和 [试用页](../../apps/demo-editor-lab) 都是私有工作区项目，直接使用 TypeScript 源码，不替换正式 UI 包。

## 运行

仓库根目录安装好依赖后，若还没有 core 构建产物，先执行 `pnpm --filter @ydesign/core... build`。然后：

```sh
pnpm --filter demo-editor-lab dev
```

打开 http://localhost:5176/ 。试用页没有联网保存，刷新后恢复初始海报。

## 从哪看起

1. [宿主入口](../../apps/demo-editor-lab/src/main.tsx)：`createStore({ document: poster })` 创建一个实例。侧栏、工具栏、工作区、页码和缩放控件都是同级组件，直接传 `store`，不用宿主包 Provider。`createStore()` 不传文档时已有一张空白页，`addPage()` 是再加一页并激活，返回页 ID。
2. [Store](src/store.ts)：只有 `openedSidePanel` 是 MobX 字段。`editor`、页面和历史不交给 MobX 代理。`addPage`、`undo` 等便利方法调用 core；其他操作直接用 `store.editor.commands`，没有第二套命令或历史。
3. [订阅](src/hooks.ts)：`useEditorState(store, selector)` 使用 `useSyncExternalStore`。选择器应返回已有引用或基本值，避免每次读取都新建数组。只有需要实时坐标的组件才订阅 `preview`。`observer` 本身不能感知 `editor.getState()` 的更新。
4. [侧栏](src/SidePanel.tsx)、[工具栏](src/Controls.tsx) 和 [画布](src/Workspace.tsx)：添加文字、图形、选择、改色、图层、撤销、缩放均走 v2 命令。工作区只负责挂载和适配容器，不从 Fabric 读数据。宿主最终释放实例时调用 `store.destroy()`。
5. [状态观察](../../apps/demo-editor-lab/src/Inspector.tsx) 和 [顶栏](../../apps/demo-editor-lab/src/Topbar.tsx) 属于 demo，不属于 SDK。一个演示宿主监听；另一个读取整份 v2 JSON，或导出当前页 PNG。

## 试试这三个动作

- 点击「图层」，再点「落日」：面板名是 MobX 状态；选区是 core 会话。两者都不改变文档。
- 拖动太阳：按住时坐标来自 `preview.transforms`；松手提交后才更新文档并通知宿主。撤销和重做会再发出 `history` 来源的通知。
- 点底部加号，再切回第一页：新增页面改变文档，切换当前页只改变会话。打开「文档 JSON」可核对 `pages`，其中不包含侧栏、选区、缩放和历史。

`const off = store.on('change', callback)` 返回解绑函数。实验版只转发 `document:changed` 的 `command`、`history` 来源，回调收到 `{ revision, source, changes }`；`load` 和字体重排 `layout` 不通知。初始排版可能使 `revision` 大于零，因此它不是通知次数。自动保存时应由宿主防抖读取 `store.toJSON()`；一次合并的撤销历史不等于一次通知。

## 验证范围

```sh
pnpm --filter demo-editor-lab build
pnpm --filter demo-editor-lab test:browser
```

[浏览器用例](../../apps/demo-editor-lab/tests/editor.mjs) 使用本机 Chrome 和刚构建的 `dist`，在独立端口测试真实拖拽、预览与通知次数、历史、多页、导出和窄屏。更改源码后需要重新 build。

本实验只覆盖单实例和基础编辑，不提供正式包的全部面板、插件配置、授权、上传或云端存储。core 的快捷键监听在 `window` 上，多实例键盘焦点隔离还需要单独验证。
