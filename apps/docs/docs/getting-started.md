---
id: getting-started
title: 快速开始
sidebar_position: 2
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 快速开始

用脚手架 **`create-ydesign`** 一条命令即可创建一个开箱即用的 [`@ydesign/react-editor`](./overview#ydesignreact-editor) 编辑器项目——内置 Vite + React + TypeScript 工程，省去手动配置依赖、样式、入口的步骤，几秒钟就能跑起来。

---

## 环境要求

- **[Node.js](https://nodejs.org/en/) 20.19+ / 22.12+**（与 Vite 7 的要求一致）
- 一个包管理器：npm / pnpm / yarn 任选其一

---

## 搭建你的第一个 Ydesign 项目

在终端执行下面的命令，按提示操作即可：

<Tabs groupId="package-manager">
  <TabItem value="npm" label="npm" default>

```bash
npm create ydesign@latest
```

  </TabItem>
  <TabItem value="pnpm" label="pnpm">

```bash
pnpm create ydesign
```

  </TabItem>
  <TabItem value="yarn" label="Yarn">

```bash
yarn create ydesign
```

  </TabItem>
</Tabs>

随后脚手架会进入交互式向导，依次询问：

1. **项目名称** —— 默认 `ydesign-project`，将作为创建的目录名
2. **是否覆盖**（仅当目标目录非空时）—— 可选择「清空目录后继续 / 忽略文件直接继续 / 取消」
3. **包名称（package name）** —— 当项目名不是合法的 npm 包名时才会询问，默认自动转换
4. **选择一个模板** —— 见下方[可选模板](#可选模板)

向导结束后，脚手架会自动生成项目并打印接下来的命令：

```bash
✔ 项目创建完成！接下来：

  cd ydesign-project
  npm install
  npm run dev
```

---

## 通过命令行参数直接指定

如果你已经想好了项目名和模板，可以用命令行参数**跳过交互**：

<Tabs groupId="package-manager">
  <TabItem value="npm" label="npm" default>

```bash
# 注意：npm 需要额外的 -- 把参数透传给脚手架
npm create ydesign@latest my-editor -- --template react-editor
```

  </TabItem>
  <TabItem value="pnpm" label="pnpm">

```bash
pnpm create ydesign my-editor --template minimal
```

  </TabItem>
  <TabItem value="yarn" label="Yarn">

```bash
yarn create ydesign my-editor --template photo-editor
```

  </TabItem>
</Tabs>

> ⚠️ **关于 `npm` 那个 `--`**：`npm create` 会先消费它自己的参数，`--` 之后的内容才会原样传给 `create-ydesign`。所以用 npm 时 `--template` 前面必须有 `--`；而 **pnpm / yarn 不需要**。

`--template`（简写 `-t`）的可选值为：`react-editor`、`minimal`、`photo-editor`。

---

## 可选模板

| 模板                                                                   | 说明                                                              | 适用场景                                     |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>react-editor</code> | 完整设计编辑器：顶栏 + 侧边栏 + 工具栏 + 画布 + 多语言 + 主题切换 | 想要一个功能齐全的「创客贴 / Canva」式编辑器 |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>minimal</code>      | 最小可运行编辑器：仅工具栏 + 画布 + 缩放按钮                      | 想从最小骨架起步、自己逐步搭 UI              |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>photo-editor</code> | 图片编辑器模式：上传 / 图片 / 蒙版 / 滤镜                         | 主打图片处理、证件照、海报底图等场景         |

每个模板都是一个标准的 **Vite + React 18 + TypeScript** 工程，开箱包含：

- 已配置好的 `@ydesign/react-editor` 与必要的 peer 依赖（antd、mobx、styled-components 等）
- 引入编辑器样式的 `import '@ydesign/react-editor/style.css'`
- 一个可直接运行的 `src/App.tsx` 示例

---

## 命令行选项

| 选项                    | 说明                         |
| ----------------------- | ---------------------------- |
| `-t, --template <name>` | 指定模板，跳过交互选择       |
| `--overwrite`           | 目标目录非空时直接清空后继续 |
| `-h, --help`            | 显示帮助信息                 |

---

## 运行项目

进入生成的目录，安装依赖并启动开发服务器：

```bash
cd my-editor
npm install
npm run dev
```

打开浏览器即可看到编辑器界面。生成后的项目结构大致如下（以 `minimal` 为例）：

```
my-editor/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx          # 应用入口
    ├── App.tsx           # 编辑器示例（创建 store + 渲染组件）
    └── vite-env.d.ts
```

`src/App.tsx` 里通过 `createStore` 创建编辑器数据源：

```tsx
import createStore from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/style.css';

const store = createStore({
  key: 'YOUR_LICENSE_KEY', // 👈 替换成你的 YDesign License Key
});
```

> 🔑 模板中的 `key` 是占位符。本地开发时可以先保留占位符跑通界面，正式使用时请替换为你的 **YDesign License Key**。

---

## 不想用脚手架？

脚手架只是为了让你**少敲几行配置**。如果你想把编辑器接入一个**已有项目**，直接安装包即可，无需脚手架：

```bash
npm install @ydesign/react-editor
```

具体的接入代码（一键启动 / 组合使用 / Headless）见 [概览 · 快速上手](./overview#快速上手)。

---

## 下一步

- 👉 [编辑器配置](./config) —— 画布尺寸、单位、初始化选项
- 👉 [定制化](./customizations) —— 替换 / 扩展 UI 组件
- 👉 [侧边面板总览](./side-panel/overview) —— 10 个内置面板的用法
- 👉 [Store API](./store-api/store) —— 读写画布状态、导入导出
- 👉 [主题与 UI 样式](./theme) —— 暗色模式与样式定制

遇到问题或有功能建议？欢迎到 [GitHub Issues](https://github.com/liaojunhao/react-fabric-editor/issues) 反馈。
