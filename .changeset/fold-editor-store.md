---
"@ydesign/core": minor
"@ydesign/react-editor": minor
---

设计文档 JSON 和撤销算法改由 `@ydesign/core` 导出，MobX store 收回 `@ydesign/react-editor`。不再发布 `@ydesign/editor-store`。`createStore` 仍从 `@ydesign/react-editor/model/store` 引入。
