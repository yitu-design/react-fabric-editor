# YDesign 编辑器项目

基于 [`@ydesign/react-editor`](https://www.npmjs.com/package/@ydesign/react-editor) 的完整画布编辑器，使用 React + Vite + TypeScript + Ant Design 构建。

## 功能

- 顶栏（文件操作 / 创建设计）
- 侧边栏（模板 / 文本 / 图片 / 形状 / 上传 / 背景 / 图层 / 尺寸）
- 工具栏 + 画布工作区 + 缩放 + 标尺
- 暗色 / 亮色主题（跟随系统）
- 中英文多语言

## 开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 配置说明

### License Key

在 `src/main.tsx` 里替换 `key` 为你的 YDesign License Key：

```ts
const store = createStore({
  key: 'YOUR_LICENSE_KEY',
});
```

### 云端保存（可选）

如果你接入了后端，可以在 `createStore` 时传入 `token` 与 `workspaceId` 开启自动保存：

```ts
const store = createStore({
  key: 'YOUR_LICENSE_KEY',
  token: 'YOUR_TOKEN',
  workspaceId: 'YOUR_WORKSPACE_ID',
});
```

并配置后端接口地址：

```ts
import { setBaseURL } from '@ydesign/react-editor/config';
setBaseURL('https://your-api.com');
```

### 多语言

翻译文件位于 `src/translations/`，可按需修改或扩展。

## 目录结构

```
src/
├── main.tsx          # 入口：创建 store / project
├── App.tsx           # 编辑器布局组装
└── translations/     # 多语言包
    ├── zh-ch.json
    └── en.json
```

## 依赖说明

`react`、`antd`、`mobx` 等列在 `package.json` 中，是因为它们是 `@ydesign/react-editor` 的 **peer 依赖**，需由你的项目显式安装。`@ydesign/core`（画布核心）会随 UI 库作为传递依赖**自动安装**，模板中无需单独声明——除非你直接在业务代码里 `import from '@ydesign/core'`。

详见 [create-ydesign · 依赖说明](https://github.com/liaojunhao/react-fabric-editor/blob/master/packages/create-ydesign/README.md#依赖说明)。
