---
id: overview
title: 概览
sidebar_position: 1
---

# @ydesign/react-editor

**@ydesign/react-editor** 是一套基于 [fabric.js v6](http://fabricjs.com/) + [React 18](https://react.dev/) + [Ant Design](https://ant.design/) 构建的 **开箱即用的设计编辑器 SDK**。
它以 Canva / 创客贴一类的在线设计应用为蓝本，抽象出 **画布渲染核心层** 和 **UI 交互层** 两层，让你既能以极低的代码量搭出一个完整的编辑器，又能按需下钻到底层对画布能力做深度定制。

> 🎯 适用场景：电商商品自定义、社交媒体设计工具、印刷品设计、证件照编辑器、海报/横幅生成器、Figma/Canva 类在线设计平台……

---

## 为什么要再造一个编辑器？

市面上已有一些优秀的画布底层库（如 [fabric.js](http://fabricjs.com/)、[Konva](https://konvajs.org/)），以及商业化的 SaaS 方案（如 Polotno）。但自研过程中遇到的问题依旧明显：

- **底层库只解决"渲染"**：选中、吸附、标尺、辅助线、撤销重做、图层、组合、滤镜、蒙版、水印、裁剪……这些业务能力仍需要你自己一行行写。
- **商业 SaaS 不够自由**：定制界面、替换组件、接私有化的素材/AI 能力时束手束脚。
- **React 组件化落地需要胶水**：fabric 是命令式的，React 是声明式的，如何同步状态、如何做响应式 UI，每个团队都要踩一遍坑。

**@ydesign/react-editor 的目标**：

- ✅ 提供**成熟的画布业务封装**（滤镜、裁剪、辅助线、标尺、历史、锁、组、快捷键、消除笔等），开箱即用
- ✅ 保持**架构清晰、分层明确**，上层 UI 完全可替换、可裁剪
- ✅ 用 **MobX + MST** 做数据层，让 React 侧写起来像"声明式"的 fabric
- ✅ 以 **Monorepo** 形式分发，需要纯画布能力可以只用 `@ydesign/core`

---

## 架构总览

整个仓库是一个 pnpm + turborepo 的 Monorepo，核心由两个包组成：

```
┌──────────────────────────────────────────────────────────────┐
│                   应用层（业务项目）                            │
│   createDesignEditorApp({ container, key, sections })        │
└──────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌──────────────────────────────────────────────────────────────┐
│              @ydesign/react-editor（UI 层）                   │
│                                                              │
│   ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│   │  SidePanel  │  │   Toolbar   │  │  Workspace  │          │
│   │  侧边面板    │  │   工具栏     │  │   画布工作区  │        │
│   └─────────────┘  └─────────────┘  └─────────────┘          │
│                                                              │
│   store (MST)  ◄────►  MobX 响应式 ◄────►  React 组件         │
│                                                              │
│              基于 Antd / TailwindCSS / lucide-react          │
└──────────────────────────────────────────────────────────────┘
                              ▲
                              │  通过 store.editor 桥接
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                @ydesign/core（画布渲染核心）                   │
│                                                              │
│   ┌──────────┐                                               │
│   │  Editor  │  ──►  EventManager（事件总线）                  │
│   └──────────┘                                               │
│        │                                                     │
│        │  持有 20+ Handler，每个负责一块业务                    │
│        ▼                                                     │
│   WorkareaHandler · ZoomHandler · ObjectsHandler ·           │
│   LayerHandler · AlignmentHandler · HistoryHandler ·         │
│   GuidelinesHandler · HotkeyHandler · ImageCropHandler ·     │
│   ImageFiltersHandler · ImageStrokeHandler · InpaintHandler· │
│   ResizeHandler · LockHandler · RendererHandler · ...        │
│        │                                                     │
│        ▼                                                     │
│   CustomCanvas  ──►  fabric.Canvas（fabric.js v6）            │
└──────────────────────────────────────────────────────────────┘
```

### 分层原则

- **`@ydesign/core`**：纯 TypeScript，不依赖任何 UI 框架，不写一行 CSS。所有画布操作最终都落到一个方法调用上。
- **`@ydesign/react-editor`**：React UI 层，内部通过一个 MST `store` 持有 `Editor` 实例，所有界面通过 `store` 读写画布。

这种分层意味着：

- 想要把 UI 换成 Vue / Solid / 原生 Web Components？只需要重写 UI 层，Core 可以完整复用。
- 想要嵌入自己的 UI 组件体系（比如 Chakra / MUI）？可以替换 `@ydesign/react-editor` 里的局部面板。
- 只需要无头画布（headless canvas）？直接用 `@ydesign/core` 就够了。

---

## 画布渲染核心

> npm i @ydesign/core

### 设计理念：Handler 化的业务拆分

fabric.js 本身只提供了非常底层的能力（对象、事件、渲染），而我们需要的业务能力（选择、吸附、撤销、裁剪、滤镜……）都需要在它之上组合。`@ydesign/core` 做的事情就是把每一块业务封装成一个独立的 **Handler**，由一个顶层的 `Editor` 类统一管理。

```ts
import { Editor } from '@ydesign/core';

const editor = new Editor({
  id: 'canvas-id',
  container: document.getElementById('editor')!,
  config: {
    size: { width: 1080, height: 1080 },
  },
});

// 所有能力都挂在对应的 handler 上
editor.zoomHandler.zoomToFit();
editor.historyHandler.undo();
editor.objectsHandler.add({ type: 'text', text: 'Hello' });
editor.imageFiltersHandler.apply(activeImage, 'grayscale');
editor.inpaintHandler.activate('brush');
```

### 核心组成

| 模块           | 职责                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------- |
| `Editor`       | 顶层编排者，持有 state / config / canvas 与所有 handler，继承自 `EventManager` 作为事件总线 |
| `CustomCanvas` | 封装 `fabric.Canvas` 的初始化、销毁、尺寸同步等生命周期                                     |
| `State`        | 纯 JS 的编辑器运行时状态（不同于 MST store，属于 core 内部状态）                            |
| `EventManager` | 简易的发布订阅，用于 core 内部 handler 间通信、以及与 UI 层通信                             |

### 内置 Handlers 一览

按能力域分组（均可独立使用）：

**画布基础**

- `WorkareaHandler` —— 工作区（画布尺寸、背景、出血位、居中逻辑）
- `ZoomHandler` —— 缩放、平移、适配屏幕
- `ResizeHandler` —— 画布尺寸拖拽调整
- `RendererHandler` —— 统一的渲染调度
- `RulerHandler` —— 标尺

**对象与图层**

- `ObjectsHandler` —— 对象增删查改、克隆、序列化
- `LayerHandler` —— 图层上移/下移、置顶/置底
- `AlignmentHandler` —— 左/中/右 · 上/中/下对齐、等距分布
- `LockHandler` —— 元素锁定
- `GuidelinesHandler` —— 智能参考线、吸附

**交互与事件**

- `EventHandler` —— 鼠标/键盘事件转发
- `HotkeyHandler` —— 可配置的快捷键系统
- `CustomHandler` —— 自定义扩展点

**历史与序列化**

- `HistoryHandler` —— 撤销/重做
- `SceneHandler` —— 场景（模板）加载、导出

**图片相关**

- `ImageCropHandler` —— 图片裁剪
- `ImageFiltersHandler` —— 图片滤镜
- `ImageStrokeHandler` —— 图片描边
- `InpaintHandler` —— AI 消除笔（涂抹/框选/圈选三种模式，导出 mask 供后端处理）

> 每个 Handler 都继承自 `Base`，共享 `editor` / `state` / `config` / `canvas` 四个上下文属性，职责单一、易于扩展。如果你需要新增一块业务（比如"二维码"、"条形码"），按同样模板写一个 `XxxHandler` 挂到 `Editor` 上即可。

---

## React UI 层

> npm i @ydesign/react-editor

UI 层基于 **React 18 + Ant Design v6 + TailwindCSS v4 + MobX + mobx-state-tree** 构建，内部遵循"**store 单一数据源 + observer 响应式渲染**"的模式。

### 数据流：MST Store

所有 UI 状态（选中元素、画布尺寸、缩放、字体列表、打开的面板……）和画布引用（`editor`）都收敛到一个 MST `Store` 中：

```ts
export const Store = types
  .model('Store', {
    width: 1080,
    height: 1080,
    scale: 1,
    unit: 'px',
    dpi: 72,
    backgroundColor: '#fff',
    selectedElementsIds: types.array(types.string),
    fonts: types.array(Font),
    editor: types.frozen<Editor | null>(null),
    // ...
  })
  .views(self => ({
    get selectedElements() {
      /* 根据 ids 返回 FabricObject 实例 */
    },
  }))
  .actions(self => ({
    setWidth(w: number) {
      self.width = w;
    },
    // ...
  }));
```

- **Views** 暴露派生状态（`selectedElements`、`activePage` 等）
- **Actions** 是唯一的状态修改入口
- 通过 `observer()` 包裹组件，画布状态变化会自动触发 UI 重渲染，反之 UI 操作通过 `store.editor.xxxHandler.xxx()` 下发到画布

这样 React 侧写起来的体验几乎是"声明式"的，开发者不需要关心 fabric 的事件流。

### UI 分区

- **`<Workspace />`** —— 画布工作区（承载 `<canvas>` DOM，挂载 `Editor` 实例）
- **`<Toolbar />`** —— 顶部工具栏，内置 10+ 子工具（文字、图片、形状、滤镜、历史、锁、组、翻转、透明度、位置、下载、AI 消除……）会根据当前选中的元素类型自动切换
- **`<SidePanel />`** —— 左侧业务面板，内置模板、文字、图片、形状、上传、背景、图层、尺寸、证件照、消除笔等面板，支持按需裁剪、自定义扩展
- **`<ZoomButtons />`** —— 右下角缩放控件
- **`<Topbar />`** —— 顶部栏

所有面板都是独立的 React 组件，通过 `DEFAULT_SECTIONS` 数组注册。你可以：

- 通过 `sections` 参数裁剪显示哪些面板
- 自定义 Tab 图标与内容（实现 `Section` 接口即可）
- 完整替换某一块面板（例如接入自家素材库）

---

## 快速上手

### 安装

```bash
# 推荐：直接安装完整 UI 版
npm install @ydesign/react-editor

# 或只需要画布能力
npm install @ydesign/core
```

### 一键启动一个完整编辑器

```tsx
import { createDesignEditorApp } from '@ydesign/react-editor';

const { store, root } = createDesignEditorApp({
  container: document.getElementById('root')!,
  key: 'YOUR_API_KEY',
  // 按需裁剪面板
  sections: ['templates', 'text', 'photos', 'shapes', 'background', 'layers'],
});

// store 是 MST 实例，可用来读写状态
store.setSize(1200, 800);
```

### 组合使用（保留最大自由度）

如果你想把工具栏、侧边栏和画布分开布局：

```tsx
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap, createStore } from '@ydesign/react-editor';
import Workspace from '@ydesign/react-editor/canvas/workspace';
import Toolbar from '@ydesign/react-editor/toolbar';
import SidePanel from '@ydesign/react-editor/side-panel';
import ZoomButtons from '@ydesign/react-editor/toolbar/zoom-buttons';

export const App = () => {
  const store = createStore({ key: 'YOUR_API_KEY' });

  return (
    <DesignEditorContainer>
      <SidePanelWrap>
        <SidePanel store={store} />
      </SidePanelWrap>
      <WorkspaceWrap>
        <Toolbar store={store} />
        <Workspace store={store} />
        <ZoomButtons store={store} />
      </WorkspaceWrap>
    </DesignEditorContainer>
  );
};
```

### 直接使用 Core（Headless）

如果你只需要画布能力、UI 完全自研：

```ts
import { Editor } from '@ydesign/core';

const editor = new Editor({
  id: 'my-canvas',
  container: document.getElementById('stage')!,
  config: {
    size: { width: 1920, height: 1080 },
  },
});

// 添加一个文本对象
editor.objectsHandler.add({
  type: 'text',
  text: 'Hello Ydesign',
  left: 100,
  top: 100,
  fill: '#111',
});

// 绑定快捷键
editor.hotkeyHandler.bind({
  'ctrl+z,command+z': () => editor.historyHandler.undo(),
  'ctrl+shift+z,command+shift+z': () => editor.historyHandler.redo(),
});
```

---

## 技术栈

| 类别     | 选型                                    |
| -------- | --------------------------------------- |
| 画布底层 | fabric.js **v6**                        |
| UI 框架  | React 18                                |
| 组件库   | Ant Design v6                           |
| 样式方案 | styled-components + TailwindCSS v4      |
| 状态管理 | MobX 6 + mobx-state-tree 6              |
| 图标     | lucide-react + Antd Icons               |
| 工具链   | pnpm workspace + turborepo + tsup + tsc |
| 语言     | TypeScript 5                            |

---

## 与同类方案的对比

| 维度         | @ydesign/react-editor | 纯 fabric.js | Konva | Polotno      |
| ------------ | --------------------- | ------------ | ----- | ------------ |
| 渲染层       | fabric.js v6          | ✓            | 自研  | 自研（闭源） |
| 上层业务封装 | ✅ 20+ Handler        | ✗            | ✗     | ✅           |
| 开箱即用 UI  | ✅ Antd 组件          | ✗            | ✗     | ✅           |
| 可替换 UI 层 | ✅ 分 Core / UI 两包  | ——           | ——    | 商业授权     |
| 响应式数据流 | ✅ MobX + MST         | ✗            | ✗     | ✅ MST       |
| 开源可定制   | ✅                    | ✅           | ✅    | ✗            |
| TypeScript   | ✅ 全链路             | ⚠️ 类型不全  | ✅    | ✅           |

---

如果你在使用中遇到问题或有功能建议，欢迎到 GitHub 仓库提 Issue / PR。
