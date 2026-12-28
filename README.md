# YDesign

基于 [Fabric.js](https://fabricjs.com/) 与 React 的 **Canva 类网页设计编辑器 SDK**。

用文档模型、命令层和可组合 UI，快速搭建白标画布工具、模板系统和可编程导出能力。存储格式为 `schemaVersion` 2.x（当前写出 `2.1.0`）。

## 特性

- **组件化接入**：`createStore()` + `store={store}`，按组件拼装侧栏 / 工具栏 / 画布
- **文档为唯一事实来源**：写入走 `store.editor.commands`，支持撤销重做与自动保存钩子
- **可裁剪 UI**：侧栏分区、工具栏槽位、主题与多语言均可扩展
- **无头内核**：`@ydesign/core/headless` 不含 Fabric，适合测试与自定义渲染器
- **导出**：JSON / PNG / JPEG / WebP / SVG；大图 PNG 支持分条导出与 `inspectExport`

## 包一览

| 包 | 说明 |
| --- | --- |
| [`@ydesign/schema`](./packages/schema) | 设计稿 Zod / JSON Schema |
| [`@ydesign/core`](./packages/core) | 文档、命令、插件、Fabric 渲染 |
| [`@ydesign/react-editor`](./packages/react-editor) | React UI 与 `createStore` |
| [`create-ydesign`](./packages/create-ydesign) | 官方脚手架 |
| `@ydesign/psd-import` | PSD 导入（可选） |

- 在线文档：https://ydesign.dev/docs
- 在线演示：https://ydesign.dev/studio/
- 本地文档：`pnpm --filter docs dev` → http://localhost:4000/docs

## 快速开始

### 脚手架（推荐）

```bash
pnpm create ydesign@latest
# 或
npm create ydesign@latest my-editor -- --template react-editor-ts
```

可选模板：完整编辑器、极简画布、图片编辑（JS / TS）。

### 在现有 React 项目中安装

```bash
pnpm add @ydesign/react-editor react react-dom mobx mobx-react-lite styled-components
```

```tsx
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { createStore } from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/ui.css';

const store = createStore({ width: 1080, height: 1080 });

export function Editor() {
  return (
    <DesignEditorContainer style={{ width: '100vw', height: '100vh' }}>
      <SidePanelWrap>
        <SidePanel store={store} />
      </SidePanelWrap>
      <WorkspaceWrap>
        <Toolbar store={store} />
        <Workspace store={store} />
      </WorkspaceWrap>
    </DesignEditorContainer>
  );
}
```

`createStore()` 已带一张空白页。更完整的 API、保存与扩展说明见 [`packages/react-editor/README.md`](./packages/react-editor/README.md) 与文档站。

## 仓库结构

```
react-fabric-editor/          # pnpm + turbo monorepo
├── packages/
│   ├── schema/               # @ydesign/schema
│   ├── core/                 # @ydesign/core
│   ├── react-editor/         # @ydesign/react-editor
│   ├── create-ydesign/       # create-ydesign
│   ├── psd-import/           # @ydesign/psd-import
│   └── vue-editor/           # 规划中
├── apps/
│   ├── demo/                 # 完整编辑器演示
│   ├── demo-v2/              # 内核 / 命令调试台
│   ├── demo-iframe/          # iframe 嵌入示例
│   └── docs/                 # Fumadocs 中文文档站
└── docs/architecture/        # 架构与迁移说明（贡献者）
```

## 本地开发

需要 **Node.js ≥ 20**、**pnpm 10**。

```bash
pnpm install
pnpm build:libs                 # 构建 schema / core / react-editor
pnpm --filter demo dev          # 演示应用
pnpm --filter docs dev          # 文档站 :4000
pnpm typecheck
pnpm test
```

架构与数据流见 [docs/architecture/README.md](./docs/architecture/README.md)。发布流程见 [.changeset/README.md](./.changeset/README.md)。

简要发版：

```bash
pnpm changeset    # 记录变更
pnpm run version  # bump 版本 + CHANGELOG
pnpm release      # 构建并发布到 npm
```

发布顺序建议：`@ydesign/schema` → `@ydesign/core` → `@ydesign/react-editor`（脚手架按需另发）。

## License

[MIT](./LICENSE) © Junhao Liao
