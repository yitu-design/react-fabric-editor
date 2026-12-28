# YDesign 编辑器项目

基于 [`@ydesign/react-editor`](https://www.npmjs.com/package/@ydesign/react-editor) 的完整画布编辑器，使用 React + Vite + JavaScript 构建。

> 业务层文件（`project.ts`、`topbar/` 等）使用 TypeScript 编写，由 Vite 直接编译，入口为 `App.jsx` / `main.jsx`。

## 功能

与 `react-editor-ts` 模板相同：顶栏、侧边栏、工具栏、画布、主题切换、多语言。

## 开始

```bash
npm install
npm run dev
npm run build
```

## 配置说明

在 `src/main.jsx` 替换 License Key；云端保存鉴权在 `src/utils/use-axios.ts` 中接入，后端地址在 `src/utils/api.ts` 中配置。详见 TypeScript 版 README。

## 依赖说明

`react`、`mobx`、`styled-components` 等为 peer 依赖；主题与业务 UI 使用 `react-editor` 内置的 shadcn 组件和语义 CSS 变量，无需额外 UI 包。

详见 [create-ydesign · 依赖说明](https://github.com/yitu-design/react-fabric-editor/blob/master/packages/create-ydesign/README.md#依赖说明)。
