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

## 进阶

需要顶栏、侧边栏、多语言、主题切换等完整能力？请使用 `react-editor` 模板：

```bash
npm create ydesign@latest my-editor -- --template react-editor
```
