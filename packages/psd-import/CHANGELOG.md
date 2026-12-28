# @ydesign/psd-import Changelog

## 0.1.0

### Minor Changes

- 1503f29: 新增 `@ydesign/schema`，用 Zod 定义 schemaVersion 2 设计稿，并导出给 AI 使用的 JSON Schema。`@ydesign/core` 改为从该包再导出类型。`@ydesign/psd-import` 改为输出 `schemaVersion: "2.1.0"` 的 `children` / `text` / `image` 文档。

### Patch Changes

- Updated dependencies [1503f29]
- Updated dependencies [259096a]
  - @ydesign/schema@1.0.0

## Unreleased

### Minor Changes

- 输出改为 schemaVersion 2：`schemaVersion: "2.1.0"`、`pages[].children`、`type: "text"` / `type: "image"`。返回前用 `@ydesign/schema` 校验。不再输出旧 Fabric JSON、`workarea` 或 `activePageId`。

## 0.0.0

### Minor Changes

- Initial scaffold: `psdToJson` converts PSD bytes into Ydesign design JSON (text + raster layers). Beta — API may change.
