# create-ydesign

基于 [`@ydesign/react-editor`](https://www.npmjs.com/package/@ydesign/react-editor) 的画布编辑器项目脚手架，交互与参数设计参照 `create-vite`，一条命令即可初始化一个开箱即用的设计 / 图片编辑器项目。

## 快速开始

> 需要 [Node.js](https://nodejs.org/en/) 20.19+ / 22.12+。

使用 NPM：

```bash
npm create ydesign@latest
```

使用 Yarn：

```bash
yarn create ydesign
```

使用 PNPM：

```bash
pnpm create ydesign
```

随后按照交互提示输入项目名称、选择模板即可。

## 直接指定项目名与模板

也可以通过命令行参数跳过交互：

```bash
# npm（注意 npm 6.x 之后需要额外的 --）
npm create ydesign@latest my-editor -- --template react-editor

# yarn
yarn create ydesign my-editor --template minimal

# pnpm
pnpm create ydesign my-editor --template photo-editor
```

## 可用模板

| 模板 | 说明 |
| --- | --- |
| `react-editor` | 完整设计编辑器：顶栏 + 侧边栏 + 工具栏 + 画布 + 多语言 + 主题切换 |
| `minimal` | 最小可运行编辑器：仅工具栏 + 画布 + 缩放按钮 |
| `photo-editor` | 图片编辑器模式：上传 / 图片 / 蒙版 / 滤镜 |

## 命令行选项

| 选项 | 说明 |
| --- | --- |
| `-t, --template <name>` | 指定模板，跳过交互选择 |
| `--overwrite` | 目标目录非空时直接清空后继续 |
| `-h, --help` | 显示帮助信息 |

## 创建后

```bash
cd my-editor
npm install
npm run dev
```

进入项目后，将 `src` 中 `createStore` 的 `key` 替换为你的 YDesign License Key 即可。

## 本地开发

```bash
# 监听模式编译 CLI
pnpm dev

# 构建产物
pnpm build
```

CLI 通过 `tsup` 打包为单文件 ESM（`dist/index.mjs`），`index.js` 为 bin 入口；模板目录 `template-*` 随包一起发布。
