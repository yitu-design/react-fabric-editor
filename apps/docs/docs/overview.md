---
id: overview
title: 概览
sidebar_position: 1
---

## 为什么选择 `polotno`？

`Polotno` 是一个偏向特定场景的 JavaScript 库和 React 组件集合，用于为多种业务场景构建设计画布编辑器。

目前已经有很多强大的 JavaScript 框架和工具可以帮助你构建画布编辑器，但它们大多数都更偏“底层”。例如 `https://konvajs.org/` 是一个 2D canvas 框架，它很好、功能也很强大，但如果你想做出一个完整的画布编辑器应用，通常仍然需要自己编写**大量代码**。

所以 `Polotno` 的目标，是用一个足够简单的工具去解决一组相对明确、有限的业务需求。它不会提供过多配置项，API 也尽量保持简洁。

这样你只需要把它接入到页面里，就可以快速获得一套完整且可用的解决方案。

## 快速开始

安装 `polotno` 包：

```bash
npm install polotno
```

初始化一个示例应用（不依赖任何框架）：

```js
import { createDemoApp } from 'polotno/polotno-app';

// 导入 blueprint 框架的样式（polotno 内部会使用）
// 如果你的打包工具不支持这样导入，也可以改用 CDN 里的 CSS（见下文）
import '@blueprintjs/core/lib/css/blueprint.css';

const { store } = createDemoApp({
  container: document.getElementById('root'),
  key: 'YOUR_API_KEY', // 你可以在这里创建：https://polotno.com/cabinet/
  // 付费许可证可以隐藏回链
  // 但如果可以保留，对 Polotno 项目支持会有帮助
  showCredit: true,
});
```

你也可以选择从 CDN 引入 CSS 样式：

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<Tabs
defaultValue="unpkg"
values={[
{label: 'unpkg', value: 'unpkg'},
{label: 'jsdelivr', value: 'jsdelivr'}
]}>
<TabItem value="unpkg">

```html
<link href="https://unpkg.com/@blueprintjs/core@5/lib/css/blueprint.css" rel="stylesheet" />
```

  </TabItem>
  <TabItem value="jsdelivr">

```html
<link href="https://cdn.jsdelivr.net/npm/@blueprintjs/core@5/lib/css/blueprint.css" rel="stylesheet" />
```

  </TabItem>
</Tabs>

## 核心概念

### Store

`Store` 是控制画布数据和元素的核心对象。它提供了用于新增 / 更新 / 删除画布对象、撤销重做、选择状态变化、缩放等能力的 API。

```js
import { createStore } from 'polotno/model/store';

const store = createStore();
const page = store.addPage();

page.addElement({
  x: 50,
  y: 50,
  type: 'text',
  fill: 'black',
  text: 'hello',
});
```

### Workarea React canvas component

这是一个用于在页面中渲染画布应用的 React 组件。它内置了常见编辑操作所需的基础能力，例如：选择、缩放、对象渲染、吸附等。

```js
import Workspace from 'polotno/canvas/workspace';

const App = () => {
  return <Workspace store={store} />;
};
```

### UI components

这是一组用于搭建通用画布编辑器应用的 React UI 组件。

- 用于对象基础操作的工具栏（例如对齐、删除、样式修改等）
- 用于添加新对象的侧边栏
- 缩放按钮
- 等等

```js
import { PolotnoContainer, SidePanelWrap, WorkspaceWrap } from 'polotno';
import { Toolbar } from 'polotno/toolbar/toolbar';
import { PagesTimeline } from 'polotno/pages-timeline';
import { ZoomButtons } from 'polotno/toolbar/zoom-buttons';
import { SidePanel } from 'polotno/side-panel';
import { Workspace } from 'polotno/canvas/workspace';

export const App = ({ store }) => {
  return (
    <PolotnoContainer style={{ width: '100vw', height: '100vh' }}>
      <SidePanelWrap>
        <SidePanel store={store} />
      </SidePanelWrap>
      <WorkspaceWrap>
        <Toolbar store={store} downloadButtonEnabled />
        <Workspace store={store} />
        <ZoomButtons store={store} />
        <PagesTimeline store={store} />
      </WorkspaceWrap>
    </PolotnoContainer>
  );
};
```

### Styles

`Polotno` 的大部分 UI 都基于 [Blueprint](https://blueprintjs.com/) 框架实现。如果你正在构建自己的自定义界面或补充组件，推荐优先考虑使用 `blueprint`。当然，你也完全可以使用自己的样式方案，或者其他 UI / 样式框架。

`Polotno` 使用了 [Blueprint Icons](https://blueprintjs.com/docs/#icons) 和 [Meronex Icons](https://icons.meronex.com/)。因此如果你想保持整体视觉风格一致，也建议优先使用它们。

### Reactivity

`Polotno` 内部基于 [mobx](https://mobx.js.org/) 实现响应式能力。你可以使用 `mobx` 的 API 为自己的应用增加响应式逻辑，也可以结合 [mobx-state-tree](https://mobx-state-tree.js.org/intro/welcome) 使用。在 React 项目里，通常会配合 `observer()` 函数：

```js
import { observer } from 'mobx-react-lite';

const App = observer(({ store }) => {
  return (
    <div>
      <p>Here we will define our own custom tab.</p>
      <p>Elements on the current page: {store.activePage?.children.length}</p>
    </div>
  );
});
```
