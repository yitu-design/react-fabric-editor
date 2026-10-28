# 评估：直接用 @cs-open/react-fabric 做编辑器

结论：**不比现在的 `core` + `editor-store` + `react-editor` 更适合做这个设计编辑器。** 它是一个声明式画布组件库，适合画面上只有少量、由 React 持有的图形。当前编辑器的主体是一篇可保存、可撤销、可多页的设计稿，这层它没有，换过去等于把引擎重写一遍。

这个目录里的页面只验证它怎么把 Fabric 对象接到 React，不作为替换方案。

## 两边各自负责什么

| | 现在的方案 | `@cs-open/react-fabric` 1.0.1 |
|---|---|---|
| 画布引擎 | `packages/core`：Fabric 画布和一组命令（对象、图层、历史、裁剪、滤镜、对齐、缩放、标尺、参考线、工作区） | 每个图形一个 React 组件，内部 `new` 一个 Fabric 对象 |
| 文档状态 | `packages/editor-store`：mobx-state-tree。多页 JSON、当前页对象镜像、选中 id、单位、字体、统一撤销时间线 | zustand 只放视口和交互：缩放、平移、是否允许选择、是否拖拽中 |
| 界面 | `packages/react-editor`：`observer` 订阅 MST | 组件 props 就是对象属性；`useReactFabric()` 订阅那份 zustand |
| 谁能用这份状态 | store 不依赖 React，Vue 也可以接 | 订阅方式绑在 React 上 |

`@cs-open/react-fabric` 自己的依赖只有 `es-toolkit` 和 `fontfaceobserver`。`fabric`、`zustand`、`use-sync-external-store`、`@floating-ui/*` 是 peer，要由使用方安装。

## 为什么不适合换掉现有引擎

**设计稿不在它的 store 里。** 现有 `pages[].data` 是每一页的完整模板，非当前页不在画布上。撤销把「页结构」和「页内编辑」排进同一条时间线。加载、导出、切页都走这棵树。react-fabric 没有文档、没有多页、没有撤销栈。用它做编辑器，这些都要在外面再造一套，而且要和「每个对象都是一个 React 组件」对齐。

**对象一多，声明式组件会变成负担。** 模板、PSD、历史恢复都是整份 JSON 进画布。现有路径是 `objectsHandler` 把 JSON 变成 Fabric 对象，图层列表读的是提交后的 `toJSON()` 镜像。react-fabric 的受控模式要求 React state 持有 `left`、`top` 等属性，再在更新时 `instance.set`。几百个对象、编组、锁定、裁剪路径都要拆成组件和 state，加载和撤销都会变成一次大范围 React 协调。

**拖拽不该每帧写回 React。** 受控属性如果在 `moving` 里 `setState`，React 会在拖拽过程中把坐标设回去，和 Fabric 的拖拽抢位置。这个 demo 因此只在 `modified`（松手）时提交坐标。现有编辑器也是这个节奏：`object:modified` 之后才 `_triggerUpdate()`，图层 JSON 也只在结构变化时整体重写。react-fabric 没有把这件事做成编辑器级的数据通道，只是组件 props 的受控/非受控开关。

**闭包问题在现有引擎里不是主路径。** `fabricObject.on('mousedown')` 如果写在 `useEffect([])` 里，会一直看到第一次渲染的 state。react-fabric 的对象组件在 props 变化时卸掉旧监听、绑上新函数，所以能读到当前渲染的值。这只在「事件回调写在 React 组件里」时有用。`packages/core` 的监听是类方法，触发时读 `this.canvas` 和 MST，不会卡住某一次渲染。另外它的画布级 `onMouseDown` 仍在空依赖的 effect 里只绑一次，一样会过期；对象事件名是 `mousedown`，它的 `onMouseDown` 会转成画布用的 `mouse:down`，绑在矩形上要用 `onMousedown`。

**已有编辑能力对不上。** 裁剪、滤镜、描边、对齐、标尺、参考线、热键、工作区缩放和局部重绘都在 `core` 的 handler 里，并且已经接到 store。react-fabric 提供的是缩放平移、自由绘制、网格、遮罩这类画布插件。`zoomIn` 只有存在背景图时才会改画布变换，这个 demo 的放大按钮是在它外面补了一次 `zoomToPoint`。

## 它确实更好的地方

画面上只有几个图形、属性本来就该由 React 持有时，它比自己 `new Canvas` 再手写同步省事：

- 图形就是组件，受控用 `left`，非受控用 `defaultLeft`，两边不能同时给。
- 对象事件跟着 props 重绑，组件里的回调能看到这次渲染的 state。
- 视口状态很小，滚轮处理函数里用 `store.getState()` 读最新的 `zoomable` / `panAble`，不靠闭包。

这些适合标注、示意图、少量可控形状。不适合一篇会保存、会撤销、会切页的设计稿。

## 值得留在现有方案里的两点

1. 交互过程中要的最新值，在回调里现读（类字段、MST、或 `getState()`），不要在 `useEffect([])` 里捕获 React state。
2. 拖拽中的几何留在 Fabric。松手的 `object:modified` 再写入 store。不要把 `store.objects` 当成每一帧的实时坐标。

实时数字如果以后要在拖拽过程中显示，单独做一条轻量快照即可，仍然不要替换 `editor-store`。

## 怎么跑这个 demo

```bash
pnpm dev:demo-react-fabric
```

配置端口是 5177。页面上可以：把计数加几下再点蓝色矩形，确认 `onMousedown` 读到的是当前计数；拖动蓝色矩形，松手后右侧坐标才更新；绿色矩形使用 `defaultLeft`，React 不跟踪它的位置。
