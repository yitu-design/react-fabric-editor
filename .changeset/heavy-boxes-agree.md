---
'@ydesign/react-editor': minor
---

BREAKING: 将 project、topbar、业务 API、证件照/消除笔面板迁出 SDK，仅保留画布 UI 骨架。移除 `/project`、`/topbar` 子路径及 `setBaseURL`/`setAPI`；Download 简化为 PNG；默认上传改为本地 blob URL。新增 `Section.nonClosable` 与 `unstable_registerToolbarComponent`。
