---
"@ydesign/schema": minor
"@ydesign/core": patch
"@ydesign/psd-import": minor
---

新增 `@ydesign/schema`，用 Zod 定义 schemaVersion 2 设计稿，并导出给 AI 使用的 JSON Schema。`@ydesign/core` 改为从该包再导出类型。`@ydesign/psd-import` 改为输出 `schemaVersion: "2.1.0"` 的 `children` / `text` / `image` 文档。
