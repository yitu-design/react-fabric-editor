# @ydesign/react-editor

https://ydesign.com/

基于 React 的 **Canva 类网页设计编辑器 UI 库**。画布渲染与对象操作由 [`@ydesign/core`](https://github.com/liaojunhao/react-fabric-editor) 负责，本包提供侧边栏、工具栏、画布工作区等 **编辑器 UI 骨架**，以及 MobX 状态层（`store`）。

> **产品边界（0.5.0+）**：云端保存、顶栏、业务 API、证件照/消除笔等业务面板**不在 SDK 内**，请参考仓库 [`apps/demo`](../../apps/demo) 或脚手架 `react-editor-ts` 模板自行接入。

完整集成示例见 [`apps/demo`](../../apps/demo)；也可通过脚手架一键生成：

```bash
npm create ydesign@latest my-editor -- --template react-editor-ts
```

---

## 目录

- [架构概览](#架构概览)
- [CanvasView：Fabric 到 React 的界面快照](#canvasviewfabric-到-react-的界面快照)
- [产品边界](#产品边界)
- [安装](#安装)
- [三种接入方式](#三种接入方式)
- [UI 布局规范](#ui-布局规范)
- [核心概念](#核心概念)
- [Store vs Handler](#store-vs-handler)
- [Store API](#store-api)
- [侧边栏（SidePanel）](#侧边栏sidepanel)
- [工具栏（Toolbar）](#工具栏toolbar)
- [业务层参考实现（demo）](#业务层参考实现demo)
- [配置与扩展](#配置与扩展)
- [子路径导入](#子路径导入)
- [构建产物](#构建产物)
- [依赖说明](#依赖说明)
- [从 0.4.x 迁移](#从-04x-迁移)
- [License](#license)

---

## 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│  Topbar（业务层，可选）  文件菜单 / 标题 / 保存状态 / 下载   │
├──────────┬──────────────────────────────────────────────────┤
│ SidePanel│  Toolbar        撤销重做 / 元素工具 / 公共操作    │
│ （SDK）   ├──────────────────────────────────────────────────┤
│ 模板     │                                                  │
│ 文本     │  Workspace          Fabric 画布（@ydesign/core）  │
│ 图片     │                                                  │
│ 形状 …   ├──────────────────────────────────────────────────┤
│          │  ZoomButtons / RulerButton（可选）                │
└──────────┴──────────────────────────────────────────────────┘
```

**数据流：**

| 层级                                     | 职责                                                                 | 所在包                                                             |
| ---------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `store`（MobX-State-Tree）               | 文档与会话：页、撤销、选中 id、缩放、背景、字体                     | `@ydesign/editor-store`（经 `react-editor/model/store` re-export） |
| `CanvasView`                             | React 界面快照：选区、叶子形状、图层。用 `useSyncExternalStore` 订阅 | **本包** `src/canvas-view`                                         |
| `store.editor`（`@ydesign/core` Editor） | Fabric 画布引擎：`*Handler` 能力面                                   | `@ydesign/core`                                                    |
| `project` / `topbar` / API（可选）       | 自动保存、远程加载、字体同步、URL 路由等业务逻辑                     | **业务项目**（见 demo）                                            |

所有 SDK UI 组件通过 `store: StoreType` 发命令。工具栏和图层面板**显示**选区、角度、透明度、描边、图层时读 `CanvasView`，不在 render 里把 `FabricObject` 当数据源。

---

## CanvasView：Fabric 到 React 的界面快照

拖拽时的几何在 Fabric 上，松手才提交。页、撤销、选中 id 在 MST。React 组件需要的是一份**纯数据快照**，所以这份快照写在 `react-editor` 里，不放进 `@ydesign/editor-store`。

`editor-store` 同时给 Vue 编辑器用，里面是文档状态。`useSyncExternalStore` 是 React 的订阅方式，和文档模型无关。

### 三份时钟

| 时钟 | 谁持有 | 什么时候变 | 谁来读 |
| ---- | ------ | ---------- | ------ |
| 文档 | `editor-store` 的 MST | 加页、切页、撤销、`setObjects`、`selectedElementsIds`、缩放 | 历史按钮、页列表、保存 |
| 画布 | Fabric `Canvas` | 每一帧的 left / top / angle / scale | Handler 命令，用户拖拽 |
| 界面 | `canvasView` 快照 | 结构变化立刻写；拖拽用 `requestAnimationFrame` 合并成一帧 | 工具栏、图层面板 |

React 渲染只读界面这份。命令仍走原来的 Handler：`store.set`、`objectsHandler.update`、`objectsHandler.setAngle`、`lockHandler.lock`。

### 模块

```
packages/react-editor/src/canvas-view/
  canvas-view.ts       CanvasView 类 + 单例 canvasView
  use-canvas-view.ts   useCanvasSelection / useCanvasShapes / useCanvasLayers / useCanvasAngle
  index.ts
```

`WorkspaceCanvas` 创建 `Editor` 之后调用 `canvasView.attach(editor)`，卸载时 `detach()`。core 不知道 React。

对外路径：

```ts
import { canvasView, useCanvasSelection, useCanvasLayers, useCanvasAngle } from '@ydesign/react-editor/canvas-view';
```

### 快照里有什么

`getSnapshot()` 返回同一引用，直到下一次发布。`useSyncExternalStore` 用 `Object.is` 比较，所以不能每次调用都 new 一个对象。

| 切片 | 内容 | 订阅钩子 | 拖拽过程中 |
| ---- | ---- | -------- | ---------- |
| `selection` | `canvas.getActiveObjects()` 的纯数据，不展开 group | `useCanvasSelection()` | 会更新（位置、角度、宽高） |
| `shapes` | 把 group 展开成叶子，对应原来的 `selectedShapes` | `useCanvasShapes()` | 会更新 |
| `selectionAngle` | `getActiveObject().angle`。多选时是 ActiveSelection 的角度 | `useCanvasAngle()` | 旋转时更新 |
| `layers` | `{ items, activeIds }`。去掉 `id === 'workarea'` 和参考线。`items` 顺序与 `getObjects()` 一致（自底向上），面板自己再倒序。`canvasIndex` 是打快照时、含 workarea 的下标。拖拽排序时 `setList` 会再读一遍当前画布顺序，因为同一次排序可能挪动多项 | `useCanvasLayers()` | **引用不变** |

`SelectionItem` 带上界面要显示的字段：`id`、`type`、`name`、`text`、几何、`angle`、`opacity`、`locked`、`visible`、`lockMovementX`、`lockRotation`、`isCropping`、`strokeWidth`、`strokeDash`、`rx`、`hasClip`。数字做了取整，避免浮点抖动让每一帧都像“变了”。

切片引用能复用就复用。某一项没变就留着旧对象；整组都没变就留着旧数组。图层面板只订阅 `layers`，拖拽时不重渲染。

### 事件怎么进快照

```mermaid
sequenceDiagram
  participant User
  participant Fabric
  participant Editor as Editor 事件总线
  participant View as canvasView
  participant React

  User->>Fabric: 拖拽 / 缩放 / 旋转
  Fabric->>View: object:moving / scaling / rotating
  Note over View: requestAnimationFrame 合并
  View->>View: 只重算 selection、shapes、selectionAngle
  View->>React: useSyncExternalStore
  Note over React: 工具栏更新，图层列表不更新

  User->>Fabric: 松手
  Fabric->>View: object:modified / selection:*
  View->>View: 重算选区 + 图层
  View->>React: 图层高亮、列表一起更新

  User->>Editor: setAngle / update / lock（很多不发 Fabric 事件）
  Editor-->>View: 有的会 emit object:modified / history:changed
  Note over View: 没事件的调用方执行 canvasView.refresh(reason)
```

监听分三组：

1. **拖拽（live）** `object:moving`、`object:scaling`、`object:rotating`。同一帧只发布一次，并且不重建 `layers`。
2. **结构（Fabric）** `object:added`、`object:removed`、`object:modified`、`selection:created`、`selection:updated`、`selection:cleared`、`text:changed`。同步重算选区和图层。
3. **结构（Editor 总线）** `object:modified`、`history:changed`、`textbox:modified`。锁定、撤销、字号走这里。core 本来就会发这些事件。

`refresh(reason)` 也是一次结构发布，并且会取消还没执行的拖拽帧，避免松手后被旧的动画帧盖掉。

这些命令**不会**自己发出上面的事件，调用后要 `refresh`：

| 调用 | 原因字符串 |
| ---- | ---------- |
| `objectsHandler.setAngle` | `set-angle` |
| `store.set({ opacity })` | `opacity` |
| `objectsHandler.update` 改描边 / 圆角 | `figure-stroke` |
| 去掉或套上 clip | `image-clip` |
| 图层改名、显隐、排序 | `layer-name` / `layer-visible` / `layer-order` |

`reason` 只写进 `snapshot.lastEvent`，方便排查，不参与渲染。

### 组件怎么接

| 组件 | 读 | 写 |
| ---- | -- | -- |
| `Toolbar` | `useCanvasSelection()` 决定类型、是否锁定、是否裁剪 | 仍把 `store` 传给子工具栏 |
| `AnglePicker` | `useCanvasAngle()` | `setAngle` 后 `refresh('set-angle')` |
| `OpacityPicker` | `useCanvasShapes()[0].opacity` | `store.set` 后 `refresh('opacity')` |
| `PositionPicker` / `GroupButton` / 复制 / 删除 | `useCanvasSelection()` 的长度、id、`locked` | 原 Handler / `store.deleteElements` / `store.clone` |
| `useLock` | `useCanvasShapes()[0].locked` | `lockHandler.lock` / `unlock`（它们会 `emit('object:modified')`，不必再 `refresh`） |
| `FigureSettings` / `FigureStroke` | 快照上的 `strokeWidth`、`strokeDash`、`rx` | `objectsHandler.update` 后 `refresh` |
| `ImageClip` | 对应 id 的 `hasClip` | 改 `clipPath` 后 `refresh('image-clip')` |
| `LayersPanel` | `useCanvasLayers()` | 点选仍 `selectElements` + `objectsHandler.selectElements`；改完图层调用 `refresh` |

文字工具栏、自定义业务工具栏如果还在读 `store.selectedElements`，会继续跟着 MST 的 `_updateTrigger` 刷新。`setupEditorListeners` 里对 `object:modified` 的 `_triggerUpdate()` 保留着，Vue 和这些旧读法不用改。新的界面不要再调用 `_triggerUpdate()`，改完对象后调用 `canvasView.refresh`。

`selectedElements` 这个 view 返回的是活的 `FabricObject`。它能用，是因为有人手动递增 `_updateTrigger`。界面快照换成纯数据之后，这条路径不再负责工具栏和图层面板的显示。

### 和「每个对象一个 React 组件」的差别

对象的 `left` / `top` 在拖拽期间只存在于 Fabric。快照在拖拽时只替换 `selection`，不把每个对象做成受控组件，也不把 `left` 写回 React state 再灌进 Fabric。松手后的 `object:modified` 才把结构（图层顺序、增删、文本）写进 `layers`。

### 接一个新的显示项

1. 显示值放进 `SelectionItem` 或 `LayerItem`，并写进 `sameSelectionItem` / `sameLayerItem`，否则字段变了也不会发布。
2. 组件用对应的 `useCanvas*` 读取，不要在 render 里读 `element.opacity` 这类活对象字段。
3. 如果这条命令不发 Fabric 事件，也不发 editor 的 `object:modified`，调用 `canvasView.refresh('你的原因')`。
4. 图层列表不要订阅 `useCanvasSelection()`。需要高亮时用 `layers.activeIds`。

---

## 产品边界

| 能力                              | SDK 内置 |   业务层（demo / 模板）    |
| --------------------------------- | :------: | :------------------------: |
| SidePanel / Toolbar / Workspace   |    ✅    |             —              |
| Store / 画布操作                  |    ✅    |             —              |
| 默认 Section（模板、文字、图片…） |    ✅    |             —              |
| Topbar / 文件菜单 / 高级下载      |    —     |   ✅ `demo/src/topbar/`    |
| Project / 云端保存 / 字体 API     |    —     |  ✅ `demo/src/project.ts`  |
| 证件照 / 消除笔面板               |    —     |  ✅ `demo/src/sections/`   |
| TextAiWrite 等业务工具栏项        |    —     |   ✅ `demo/src/toolbar/`   |
| 后端 API 对接                     |    —     | ✅ `demo/src/utils/api.ts` |

SDK 只提供可复用的编辑器 UI，业务逻辑由宿主应用自行组装。

---

## 安装

```bash
npm install @ydesign/react-editor
```

**必须**在入口引入样式：

```ts
import '@ydesign/react-editor/style.css';
```

peer 依赖：`react`、`react-dom`、`mobx`、`mobx-react-lite`、`mobx-state-tree`、`styled-components`。UI 基于项目内置的 shadcn 组件实现，无需额外安装 UI 组件库。详见 [依赖说明](#依赖说明)。

---

## 三种接入方式

### 1. 一键挂载（最快）

适合演示、内嵌页、不需要顶栏/云端能力的场景。

```ts
import { createDesignEditorApp } from '@ydesign/react-editor';
import '@ydesign/react-editor/style.css';

const { store, root } = createDesignEditorApp({
  container: document.getElementById('root')!,
  key: 'YOUR_LICENSE_KEY', // https://ydesign.com/cabinet/
  sections: ['text', 'photos', 'shapes', 'upload', 'background', 'layers'],
});

// createDemoApp 是 createDesignEditorApp 的别名
```

内置布局：侧边栏 + 工具栏 + 画布 + 缩放按钮 + 下载按钮（一键 PNG）。

### 2. 组件拼装（推荐，可完全定制）

按需组合 SDK 组件；顶栏、Project、业务 Section 从业务目录引入。参考 [`apps/demo/src/App.tsx`](../../apps/demo/src/App.tsx)：

```tsx
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import createStore from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/style.css';

// 以下为业务层（demo / 脚手架模板提供，不在 SDK 内）
import { Topbar } from './topbar/topbar';
import { useProject } from './project';
import { resolveSections } from './sections';
import { toolbarComponents } from './toolbar';

const store = createStore({ key: 'YOUR_LICENSE_KEY' });

function App() {
  const project = useProject();

  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Topbar store={store} />
      <DesignEditorContainer>
        <SidePanelWrap>
          <SidePanel store={store} sections={resolveSections()} defaultSection="templates" />
        </SidePanelWrap>
        <WorkspaceWrap>
          <Toolbar store={store} downloadButtonEnabled components={toolbarComponents} />
          <Workspace store={store} />
          <ZoomButtons store={store} />
          <RulerButton store={store} />
        </WorkspaceWrap>
      </DesignEditorContainer>
    </div>
  );
}
```

### 3. CDN / UMD（无打包器）

```html
<link rel="stylesheet" href="./style.css" />
<script src="./react-editor.bundle.js"></script>
<script>
  const { createDemoApp } = window.YDesignEditor;
  const { store } = createDemoApp({
    container: document.getElementById('app'),
    key: 'YOUR_LICENSE_KEY',
  });
</script>
```

导入路径：`@ydesign/react-editor/bundle`，全局变量 `window.YDesignEditor`。

---

## UI 布局规范

### 布局容器

| 组件                    | 说明                                         |
| ----------------------- | -------------------------------------------- |
| `DesignEditorContainer` | 根 flex 容器，桌面端横向、移动端纵向         |
| `SidePanelWrap`         | 侧边栏外层，控制宽度/移动端底部 Tab          |
| `WorkspaceWrap`         | 工作区外层，纵向排列工具栏 + 画布 + 浮动控件 |

### 推荐组合

| 场景               | 组件                                                                        |
| ------------------ | --------------------------------------------------------------------------- |
| **完整设计编辑器** | Topbar（业务）+ SidePanel + Toolbar + Workspace + ZoomButtons + RulerButton |
| **最小编辑器**     | Toolbar + Workspace + ZoomButtons（无侧边栏、无顶栏）                       |
| **图片编辑器**     | 精简 SidePanel（`upload` / `photos`）+ ImageToolbar 相关能力                |

### 主题

SDK 内置 shadcn 组件，主题由 `@ydesign/react-editor/style.css` 中的语义 CSS 变量驱动。demo 中通过 SDK 自带的 `ThemeSwitcher` 切换明暗与主色，业务项目可按需接入，无需额外安装 UI 或 token 包。

---

## 核心概念

### createStore

创建编辑器状态实例，**整个应用只应有一个 store**。

```ts
import createStore from '@ydesign/react-editor/model/store';

const store = createStore({
  key: 'YOUR_LICENSE_KEY', // 必填，License Key
});
```

`Workspace` 挂载后会自动创建 `@ydesign/core` 的 `Editor` 实例并写入 `store.editor`。

### 选中元素

```ts
store.selectElements(['element-id-1']); // 写入 MST 选中 ids（见下方「易混点」）

store.selectedElements; // FabricObject[]
store.selectedShapes; // 递归展开 group 后的子元素
store.selectedElementsIds;
```

要从代码驱动**画布选区高亮**，需配合 Handler：

```ts
const obj = store.getElementById('id');
if (obj) store.editor?.objectsHandler.select([obj]);
```

### 初始化空白画布

`Workspace` 挂载后 `store.editor` 才可用，初始化逻辑放在 `useEffect` 中：

```ts
useEffect(() => {
  store.setSize({ width: 1080, height: 1080 });
  store.setUnit({ unit: 'px', dpi: 72 });
  store.setBackgroundColor('#ffffff', false);
  store.editor?.objectsHandler.updateContextObjects();
  store.editor?.historyHandler.init();
}, []);
```

### 加载 / 导出

```ts
await store.loadJSON(templateData);

const json = store.toJSON();
const blob = await store.toBlob({ multiplier: 2, format: 'png' });
await store.saveAsImage({ multiplier: 1, format: 'jpeg', fileName: 'design' });
```

---

## Store vs Handler

底层是 Fabric.js（`@ydesign/core` 的 `*Handler`），Store 上部分方法是为 DX 做的**薄封装**（曾参考 Polotno「一切走 store」）。不必也不该把所有 Handler 再包一层。

**口令：Store = 可观察应用状态 + 高频便利；Handler = 画布引擎能力面。**

| 你想做什么                                                  | 用哪里                         |
| ----------------------------------------------------------- | ------------------------------ |
| UI / 会话 / 侧栏 / 单位 / 字体列表                          | **`store.*`**                  |
| 日常增删改、画板尺寸/背景、常用导出、简单图层               | **优先 `store.*`**             |
| 历史、真实缩放、对齐、锁定、裁剪、滤镜、描边、消除笔、组合… | **`store.editor?.xxxHandler`** |
| 自动保存 / 顶栏 / 业务 API                                  | **业务项目（demo）**           |

### A. 只用 Store

| API                                             | 说明                              |
| ----------------------------------------------- | --------------------------------- |
| `openSidePanel` / `openedSidePanel`             | 侧栏                              |
| `setUnit` / `unit` / `dpi`                      | 显示单位（仅 Store）              |
| `rulesVisible` / `bleed*`                       | 标尺 / 出血 UI                    |
| `fonts` / `addFont` / `removeFont` / `loadFont` | 字体域                            |
| `selectedElementsIds` / `selectElements(ids)`   | 选中 id 状态                      |
| `scale` / `setScale`                            | 缩放**显示值**（非真实视口）      |
| `on('change')` / `objects`                      | 对象快照变更                      |
| `saveAsImage`                                   | `toBlob` + 下载（Store 独有便利） |
| `token` / `custom`                              | 会话与扩展                        |

### B. 优先 Store（薄封装 → Handler）

| Store                                             | 实际转发                                 |
| ------------------------------------------------- | ---------------------------------------- |
| `set` / `addElement` / `deleteElements` / `clone` | `objectsHandler.*`                       |
| `setSize` / `setBackgroundColor`                  | `workareaHandler.*`（+ UI 镜像）         |
| `toJSON` / `toBlob` / `toDataURL` / `toObject`    | `rendererHandler.*`                      |
| `loadJSON`                                        | 字体匹配 + `sceneHandler.importFromJSON` |
| `moveElements*` / `canMove*`                      | `layerHandler.*`                         |

### C. 必须用 Handler

| Handler                                                           | 典型能力                                                            |
| ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| `historyHandler`                                                  | `init` / `undo` / `redo`                                            |
| `zoomHandler`                                                     | **真实**缩放：`zoomToFit` / `zoomToRatio`…                          |
| `objectsHandler`                                                  | `group` / `ungroup` / `clear` / `setTextStyle` / `select(objects)`… |
| `alignmentHandler` / `lockHandler`                                | 对齐、锁定                                                          |
| `imageCropHandler` / `imageFiltersHandler` / `imageStrokeHandler` | 裁剪、滤镜、描边                                                    |
| `inpaintHandler`                                                  | AI 消除笔                                                           |
| `rulerHandler` / `guidelinesHandler`                              | 标尺、智能参考线                                                    |
| `hotkeyHandler` / `layerHandler`（高级）                          | 快捷键、细粒度图层                                                  |

### 易混点

| 问题       | 说明                                                                            |
| ---------- | ------------------------------------------------------------------------------- |
| 选中双通道 | `store.selectElements(ids)` 只写 MST；改画布选区用 `objectsHandler.select(...)` |
| 缩放双通道 | `store.setScale` 是 UI 数字；真实视口用 `zoomHandler.*`                         |
| 空 stub    | 不要用 `store.clear()` / `setElementZIndex` → 用对应 Handler                    |
| 新增 API   | 已有 Handler 就不要再在 Store 空包一层                                          |

更完整的决策表与 Handler 清单见 [`.agents/skills/react-editor/api-reference.md`](../../.agents/skills/react-editor/api-reference.md) 与 [mobx-state-architecture.md](../../docs/architecture/mobx-state-architecture.md)。

---

## Store API

### 画布与工作区

| 方法                                    | 说明                                                |
| --------------------------------------- | --------------------------------------------------- |
| `setSize({ width, height })`            | 画板尺寸（px）→ `workareaHandler`                   |
| `setUnit({ unit, dpi })`                | 显示单位（`px` / `mm` / `cm` / `in`），**仅 Store** |
| `setBackgroundColor(color, isHistory?)` | 背景色 / 渐变 → workarea + UI 镜像                  |
| `setScale(scale)`                       | 缩放**显示值**；真实缩放用 `zoomHandler`            |
| `width` / `height` / `scale`            | UI 镜像字段                                         |

### 元素操作

| 方法                                                     | 说明                                |
| -------------------------------------------------------- | ----------------------------------- |
| `addElement(json, isHistory?, autoSelect?)`              | 添加元素 → `objectsHandler.addJson` |
| `set(options, element?)`                                 | 改属性 → `objectsHandler.update`    |
| `deleteElements(ids)`                                    | 删除                                |
| `clone()`                                                | 复制选中                            |
| `selectElements(ids)`                                    | 写 MST 选中 ids（见易混点）         |
| `getElementById` / `selectedElements` / `selectedShapes` | 查询                                |

### 图层

| 方法                                  | 说明                         |
| ------------------------------------- | ---------------------------- |
| `moveElementsUp/Down/Top/Bottom(ids)` | 简单图层移动（优先用这些）   |
| `canMoveElementsUp(ids)` 等           | 是否可移动                   |
| 更细排序                              | `store.editor?.layerHandler` |

### UI 状态

| 属性 / 方法              | 说明                           |
| ------------------------ | ------------------------------ |
| `openedSidePanel`        | 当前侧栏                       |
| `openSidePanel(name)`    | 打开/切换（`''` 关闭）         |
| `rulesVisible`           | 标尺是否可见                   |
| `on('change', callback)` | `objects` 快照变化（自动保存） |

### 字体

```ts
store.addFont({ fontFamily: 'MyFont', url: 'https://.../font.woff2', name: '我的字体' });
await store.loadFont('MyFont');
```

完整说明见 [editor-store 字体处理架构](../editor-store/README.md#字体处理架构)。团队字体拉取参考 demo `project.getGlobalFont()`。

### Editor Handler（低层）

```ts
store.editor?.historyHandler.undo();
store.editor?.zoomHandler.zoomToFit();
store.editor?.objectsHandler.group();
store.editor?.imageCropHandler.cropCancel();
store.editor?.rendererHandler.toDataURL(...);
```

---

## 侧边栏（SidePanel）

### 内置 Section（`DEFAULT_SECTIONS`）

| name         | 面板        | 默认显示在 Tab 列表 |
| ------------ | ----------- | ------------------- |
| `templates`  | 模板库      | ✅                  |
| `text`       | 文字        | ✅                  |
| `photos`     | 图片素材    | ✅                  |
| `shapes`     | 形状 / 线条 | ✅                  |
| `upload`     | 本地上传    | ✅                  |
| `background` | 背景        | ✅                  |
| `layers`     | 图层        | ✅                  |
| `size`       | 尺寸调整    | ✅                  |

证件照（`idphoto`）、消除笔（`inpaint`）等业务面板**不在 SDK 默认列表中**，需在业务层自定义 Section 后传入 `sections` prop。参考 [`apps/demo/src/sections/`](../../apps/demo/src/sections/)。

### 筛选显示的 Section

```tsx
<SidePanel store={store} sections={['text', 'photos', 'shapes', 'upload']} defaultSection="text" />
```

### 自定义 Section

```tsx
import { SectionTab, DEFAULT_SECTIONS, type Section } from '@ydesign/react-editor/side-panel';

const MySection: Section = {
  name: 'my-panel',
  Tab: props => (
    <SectionTab name="自定义" {...props}>
      <MyIcon size={20} />
    </SectionTab>
  ),
  Panel: ({ store }) => <MyPanel store={store} />,
};

// SDK 默认面板 + 业务面板
<SidePanel store={store} sections={[...DEFAULT_SECTIONS, MySection]} />;
```

### `nonClosable`：沉浸式工作流

对于消除笔、证件照等需要用户完成操作后才能关闭的面板，设置 `nonClosable: true`：

```tsx
const InpaintSection: Section = {
  name: 'inpaint',
  visibleInList: false,
  nonClosable: true, // 打开后不可点击遮罩 / Tab 关闭
  Tab: /* ... */,
  Panel: ({ store }) => <InpaintPanel store={store} />,
};

// 程序打开
store.openSidePanel('inpaint');
```

---

## 工具栏（Toolbar）

工具栏根据**当前选中元素类型**自动切换：

| 元素 type                                           | 工具栏组件                             |
| --------------------------------------------------- | -------------------------------------- |
| `textbox`                                           | `TextToolbar`                          |
| `image`                                             | `ImageToolbar`                         |
| `path` / `rect` / `circle` / `ellipse` / `triangle` | `FigureToolbar`                        |
| 多选同类型                                          | 对应类型工具栏                         |
| 多选不同类型                                        | `ManyToolbar`                          |
| 无选中                                              | `DefaultToolbar`（背景色、上传图片等） |
| 裁剪中                                              | `CropImageToolbar`                     |

### 替换右侧操作区

```tsx
<Toolbar
  store={store}
  components={{
    ActionControls: () => <MyDownloadButton store={store} />,
    // 也可替换：History / Position / Opacity / Lock / Duplicate / Remove / Group
  }}
/>
```

SDK 内置 `DownloadButton` 为一键 PNG 导出。带格式/质量/倍率选择的**高级下载**见 demo 的 `topbar/download-button.tsx`。

### 注册自定义元素工具栏

```ts
import { registerToolbarComponent } from '@ydesign/react-editor/toolbar';

registerToolbarComponent('my-type', MyTypeToolbar);
```

### 扩展工具栏子项（`extendToolbar`）

通过 `components` 传入**以工具栏 type 为前缀**命名的组件，由 `extendToolbar` 自动收集：

| 工具栏 | `extendToolbar` 的 `type` | 组件名前缀示例     |
| ------ | ------------------------- | ------------------ |
| 无选中 | `default`                 | `DefaultMyFeature` |
| 文字   | `text`                    | `TextAiWrite`      |
| 图片   | `image`                   | `ImageMyFilter`    |
| 形状   | `figure`                  | `FigureMyTool`     |

```tsx
// demo/src/toolbar/text-ai-write.tsx
export const TextAiWrite = ({ store, element }) => (/* ... */);

export const toolbarComponents = {
  TextAiWrite, // 仅出现在选中文字时的 TextToolbar
};

<Toolbar store={store} components={toolbarComponents} />
```

> 组件名必须**以 type 开头**且**不等于 type 本身**（如 `Text` 不行，`TextAiWrite` 可以）。

---

## 业务层参考实现（demo）

以下能力已从 SDK 迁出，完整参考实现位于 [`apps/demo/src/`](../../apps/demo/src/)：

| 文件 / 目录                 | 职责                                           |
| --------------------------- | ---------------------------------------------- |
| `project.ts`                | 自动保存、远程加载、字体 API、`ProjectContext` |
| `topbar/`                   | 顶栏、文件菜单、高级下载、PSD 导入             |
| `utils/api.ts`              | 后端端点构造与请求                             |
| `sections/`                 | 证件照、消除笔等业务 Section                   |
| `toolbar/text-ai-write.tsx` | 文字 AI 写作工具栏扩展                         |

### Project 接入模式（业务层）

```tsx
// demo/src/project.ts 提供 createProject / ProjectContext / useProject
import { useProject } from './project';

const project = useProject();
await project.getGlobalFont(); // 拉取团队字体
await project.firstLoad(); // 从 URL 或远程加载设计
```

| 属性 / 方法             | 说明                                                    |
| ----------------------- | ------------------------------------------------------- |
| `firstLoad(data?)`      | 从 URL 参数或传入 JSON 加载设计                         |
| `save()`                | 手动触发保存                                            |
| `getGlobalFont(fonts?)` | 加载团队字体到全局字体库                                |
| `status`                | `loading` / `save` / `has-changes` / `saving` / `saved` |
| `skipSaving`            | 设为 `true` 可暂停自动保存                              |

### URL 参数约定（demo 实现）

| 参数                                     | 说明             |
| ---------------------------------------- | ---------------- |
| `?id=xxx&type=me`                        | 从个人资产加载   |
| `?id=xxx&type=record`                    | 从作图记录加载   |
| `?createEmptyPoster=true`                | 创建空白画布     |
| `?width=1000&height=1000&unit=px&dpi=72` | 空白画布尺寸     |
| `?sections=text,photos,shapes`           | 限定侧边栏       |
| `?defaultSection=text`                   | 默认打开的侧边栏 |

---

## 配置与扩展

### 形状 / 线条库

```ts
import { PathShapeLibs, PathLineLibs } from '@ydesign/react-editor/config';
```

### 多语言

```ts
import { setTranslations } from '@ydesign/react-editor/config';

setTranslations(zh, { validate: true });
```

翻译 key 分布在 `toolbar.*`、`sidePanel.*`、`topbar.*` 等命名空间。`translate('sidePanel.text')` 可在业务代码中使用。

### 不稳定 API

```ts
import { unstable_registerToolbarComponent } from '@ydesign/react-editor/config';
```

用于在 config 入口注册自定义元素工具栏（与 `@ydesign/react-editor/toolbar` 的 `registerToolbarComponent` 相同）。

---

## 子路径导入

本包采用**多入口 ESM** 构建，支持按需导入：

```ts
// 主入口
import { DesignEditorApp, createDesignEditorApp } from '@ydesign/react-editor';

// SDK 子模块
import { Toolbar, registerToolbarComponent } from '@ydesign/react-editor/toolbar';
import { SidePanel, DEFAULT_SECTIONS, type Section } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { canvasView, useCanvasSelection } from '@ydesign/react-editor/canvas-view';
import createStore from '@ydesign/react-editor/model/store';
import { PathShapeLibs, setTranslations } from '@ydesign/react-editor/config';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { unitToPx, pxToUnitRounded } from '@ydesign/react-editor/utils/unit';
import { useLock } from '@ydesign/react-editor/hooks/use-lock';
```

> **0.5.0 起已移除**：`@ydesign/react-editor/project`、`@ydesign/react-editor/topbar/*`，以及 config 中的 `setBaseURL` / `setAPI` / `getBaseURL`。

完整导出列表见 [`package.json` exports 字段](./package.json)。

---

## 构建产物

`pnpm build` 产出两类产物：

| 产物       | 路径                          | 格式 | 适用场景                      |
| ---------- | ----------------------------- | ---- | ----------------------------- |
| ESM 多入口 | `dist/**/*.js`                | ESM  | npm / Vite / Webpack 等打包器 |
| UMD 单文件 | `dist/react-editor.bundle.js` | UMD  | CDN / `<script>` 标签         |

- **ESM**：peer 依赖和 `@ydesign/core` 不内联，由宿主项目提供。
- **UMD**：React、mobx 等运行时依赖内联，暴露 `window.YDesignEditor`。
- 样式统一在 `dist/style.css`，路径 `@ydesign/react-editor/style.css`。

---

## 依赖说明

### Peer 依赖（宿主项目必须安装）

`react`、`react-dom`、`mobx`、`mobx-react-lite`、`mobx-state-tree`、`styled-components`

### 传递依赖（自动安装）

`@ydesign/core`、`@ydesign/editor-store` 列在本包 `dependencies` 中，标准集成**无需**在业务 `package.json` 中重复声明。shadcn 组件与语义 CSS 变量已直接内置在 `react-editor` 中，不存在需要额外安装的独立 UI 包。

**需要手动安装的情况：** 业务代码直接 `import from '@ydesign/core'`（如自定义 Handler、`ITemplate` 类型）。pnpm 严格模式下传递依赖不可直接 import：

```bash
pnpm add @ydesign/core
```

更多脚手架说明见 [create-ydesign · 依赖说明](https://github.com/liaojunhao/react-fabric-editor/blob/master/packages/create-ydesign/README.md#依赖说明)。

---

## 从 0.4.x 迁移

| 0.4.x（已移除）                               | 0.5.0 迁移方式                                  |
| --------------------------------------------- | ----------------------------------------------- |
| `import from '@ydesign/react-editor/project'` | 复制 demo `project.ts` 到业务项目               |
| `import from '@ydesign/react-editor/topbar'`  | 复制 demo `topbar/` 到业务项目                  |
| `setBaseURL` / `setAPI`                       | 在业务层自建 `utils/api.ts`                     |
| 内置 `IdphotoSection` / `InpaintSection`      | 参考 demo `sections/` 自定义接入                |
| 内置 `TextAiWrite`                            | 参考 demo `toolbar/text-ai-write.tsx`           |
| COS 上传（`store.token` + 默认上传）          | 业务层自行实现上传；SDK 默认上传为本地 blob URL |
| 高级下载 Popover                              | 参考 demo `topbar/download-button.tsx`          |

或使用脚手架重新生成项目：

```bash
npm create ydesign@latest my-editor -- --template react-editor-ts
```

---

## License

1. 非商业产品与本地开发可免费使用。
2. 商业使用需购买授权：https://ydesign.com/
3. 请遵守版权协议。

详见 [LICENSE](./LICENSE)。
