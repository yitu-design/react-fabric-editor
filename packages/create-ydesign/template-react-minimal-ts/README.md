# YDesign 最小编辑器模板

基于 [`@ydesign/react-editor`](https://www.npmjs.com/package/@ydesign/react-editor) 的最小可运行画布编辑器，只包含**工具栏 + 画布 + 缩放按钮**，适合作为快速接入的起点。

## 快速开始

```bash
npm install
npm run dev
```

打开浏览器访问终端提示的地址（默认 `http://localhost:5173`）。

## 配置 License Key

编辑 `src/App.tsx`，将 `createStore` 的 `key` 替换为你的 License Key：

```ts
const store = createStore({
  key: 'YOUR_LICENSE_KEY',
});
```

## 目录结构

```
.
├── index.html
├── src
│   ├── App.tsx       # 编辑器组装（工具栏 / 画布 / 缩放）
│   └── main.tsx      # 应用入口
└── vite.config.ts
```

## 依赖说明

`react`、`mobx`、`styled-components` 等列在 `package.json` 中，是因为它们是 `@ydesign/react-editor` 的 **peer 依赖**，需由你的项目显式安装。主题与业务 UI 使用 `react-editor` 内置的 shadcn 组件和语义 CSS 变量，无需额外 UI 包。`@ydesign/core`（画布核心）会随 `react-editor` 作为传递依赖**自动安装**，模板中无需单独声明——除非你直接在业务代码里 `import from '@ydesign/core'`。

详见 [create-ydesign · 依赖说明](https://github.com/yitu-design/react-fabric-editor/blob/master/packages/create-ydesign/README.md#依赖说明)。

## 进阶

需要顶栏、侧边栏、多语言、主题切换等完整能力？请使用 `react-editor` 模板：

```bash
npm create ydesign@latest my-editor -- --template react-editor
```
