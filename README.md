# ydesign

基于 [Fabric.js v6](https://fabricjs.com/) 与 React 实现的设计编辑工具集。

## 架构与 AI 接手

- [架构与接手指南](./docs/architecture/README.md)：了解现有调用关系与重构目标。计划在单个 Core 内统一数据同步和插件机制，默认使用 Fabric.js，允许注入自定义 `Renderer`。
- [SDK 渐进迁移路线图](./docs/architecture/sdk-migration.md)：接手任务先看顶部进度记录，再按阶段核对兼容要求、验收和回退步骤。目标设计不代表已发布的 API。

## 仓库结构

```
react-fabric-editor (monorepo, pnpm + turbo)
│
├── packages/
│   ├── core/             ← @ydesign/core         （npm 发布）
│   ├── react-editor/     ← @ydesign/react-editor （npm 发布）
│   ├── create-ydesign/   ← create-ydesign        （npm 发布，脚手架）
│   └── vue-editor/       ← @ydesign/vue-editor   （规划中）
│
└── apps/
    ├── demo/             ← 内部 demo 应用
    └── docs/             ← 文档站（Docusaurus）
```

## 快速开始

```bash
pnpm install        # 安装依赖
pnpm build          # 构建所有包（开发自查）
pnpm dev            # 启动 demo + docs dev server
```

子项目独立调试：

```bash
pnpm --filter demo dev          # 仅启 demo
pnpm --filter docs dev          # 仅启文档站
```

## 维护与发布

完整流程见 [RELEASING.md](./RELEASING.md)，含：

- 项目全景与依赖关系
- npm 认证一次性配置
- 日常 changeset 流程
- 三类发布通道（核心 SDK / 脚手架 / 文档）
- 依赖维护与应急处理

简而言之：

```bash
pnpm changeset      # 改完代码写一份变更说明
pnpm version        # 准备发布：自动 bump + 改 CHANGELOG + 同步 docs
pnpm release        # 构建 + 发布到 npm + 打 tag
```

## License

[MIT](./LICENSE.md) © junhaoliao

