# YDesign 图片编辑器模板

基于 [`@ydesign/react-editor`](https://www.npmjs.com/package/@ydesign/react-editor) 的图片编辑器模式，侧边栏聚焦图片处理能力：**上传 / 图片素材 / 背景**。选中图片后，工具栏会自动出现裁剪、蒙版、滤镜等操作。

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

## 自定义侧边栏

侧边栏通过 `sections` 控制展示哪些面板，传入面板名称数组即可：

```tsx
<SidePanel store={store} sections={['upload', 'photos', 'background']} defaultSection="upload" />
```

可选面板：`templates` `text` `photos` `shapes` `upload` `background` `layers` `size`。

## 目录结构

```
.
├── index.html
├── src
│   ├── App.tsx       # 编辑器组装（侧边栏 / 工具栏 / 画布）
│   └── main.tsx      # 应用入口
└── vite.config.ts
```

## 依赖说明

`react`、`mobx`、`styled-components` 等列在 `package.json` 中，是因为它们是 `@ydesign/react-editor` 的 **peer 依赖**，需由你的项目显式安装。主题与业务 UI 使用 `react-editor` 内置的 shadcn 组件和语义 CSS 变量，无需额外 UI 包。`@ydesign/core`（画布核心）会随 `react-editor` 作为传递依赖**自动安装**，模板中无需单独声明——除非你直接在业务代码里 `import from '@ydesign/core'`。

详见 [create-ydesign · 依赖说明](https://github.com/yitu-design/react-fabric-editor/blob/master/packages/create-ydesign/README.md#依赖说明)。

## 进阶

需要完整设计编辑器（顶栏、模板、文字、多语言、主题切换等）？请使用 `react-editor` 模板：

```bash
npm create ydesign@latest my-editor -- --template react-editor
```
