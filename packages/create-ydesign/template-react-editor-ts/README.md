# YDesign 编辑器项目

基于 [`@ydesign/react-editor`](https://www.npmjs.com/package/@ydesign/react-editor) 的完整画布编辑器，使用 React + Vite + TypeScript 构建。

## 功能

- 顶栏（文件操作 / 创建设计）
- 侧边栏（模板 / 文本 / 图片 / 形状 / 上传 / 背景 / 图层 / 尺寸）
- 工具栏 + 画布工作区 + 缩放 + 标尺
- 明暗主题与主色切换（`react-editor` 内置 shadcn 组件 + 语义 CSS 变量）
- 中英文多语言

## 开始

```bash
npm install
npm run dev
npm run build
```

## 配置说明

### License Key

在 `src/main.tsx` 里替换 `key`：

```ts
const store = createStore({
  key: 'YOUR_LICENSE_KEY',
});
```

### 云端保存（可选）

在 `src/utils/use-axios.ts` 的 `getAccessToken()` 中返回业务登录态，并在 `src/utils/api.ts` 配置后端地址：

```ts
import { setBaseURL } from './utils/api';
setBaseURL('https://your-api.com');
```

### 多语言

翻译文件位于 `src/translations/`，可按需修改或扩展。

## 目录结构

```
src/
├── main.tsx          # 入口：创建 store / project
├── App.tsx           # 编辑器布局组装
├── project.ts        # 业务层：自动保存、远程加载、字体 API
├── topbar/           # 顶栏、文件菜单、高级下载
├── utils/            # 后端 API、axios 封装
└── translations/     # 多语言包
```

## 依赖说明

`react`、`mobx`、`styled-components` 等是 `@ydesign/react-editor` 的 **peer 依赖**，需由项目显式安装；`@ydesign/core` 已作为直接依赖声明，供 `project.ts` 构建初始 v2 文档与引用文档类型。主题与业务层 UI 使用 `react-editor` 内置的 shadcn 组件和语义 CSS 变量，无需额外 UI 包。

详见 [create-ydesign · 依赖说明](https://github.com/yitu-design/react-fabric-editor/blob/master/packages/create-ydesign/README.md#依赖说明)。
