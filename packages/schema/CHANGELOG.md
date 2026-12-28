# @ydesign/schema Changelog

## 1.0.0

### Major Changes

- 259096a: 收紧公开入口。`@ydesign/core` 删除 `/legacy`、旧 Handler 包装插件和内部计算函数的导出，Fabric 插件工厂不再接受 `config` 参数。`@ydesign/react-editor` 的子路径改为逐个列出，删除 `/style.css`、`/pages`、`createDemoApp` 等重复入口，以及没有使用的线条和形状配置字段。

### Minor Changes

- 1503f29: 新增 `@ydesign/schema`，用 Zod 定义 schemaVersion 2 设计稿，并导出给 AI 使用的 JSON Schema。`@ydesign/core` 改为从该包再导出类型。`@ydesign/psd-import` 改为输出 `schemaVersion: "2.1.0"` 的 `children` / `text` / `image` 文档。

## 0.1.0

### Minor Changes

- 新增 `@ydesign/schema`：用 Zod 定义 schemaVersion 2 设计稿，导出类型、宽松/完整校验，以及给 AI 使用的 JSON Schema。
