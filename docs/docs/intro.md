---
sidebar_position: 1
---

# 概述

Let's discover **Docusaurus in less than 5 minutes**.

## 快速开始

Install tdesign-editor package:

```js
npm install tdesign-editor
```

## 核心概念

:::info

Some **content** with _Markdown_ `syntax`. Check [this `api`](#).

:::

### Store

Store is the main object to control data and elements of canvas. It provides API for adding/updating/removing canvas objects, undo/redo, selection changes, zooming.

### Workarea React 画布组件

React component for drawing canvas app on the page; comes with basic functionality for common edits: selection, resize, actual drawing of objects, snapping, etc.

### UI 组件

Set of React components for general canvas editor app.

- a toolbar for basic objects manipulations actions (such as align, remove, change objects styles, etc).
- side panels for adding new objects
- zooming buttons

### 样式

Most of editor UI is made with Blueprint framework

### 状态管理

The core of Polotno is built using the mobx library.

```jsx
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
