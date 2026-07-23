# @ydesign/editor-store

> 仅记录主要能力变更；琐碎修复与依赖 bump 不收录。

## 0.3.0

- 多页能力增强：文档 + 画布统一撤销时间线；`loadJSON` 支持 replace / append / replace-page；切页与 append 时缩略图防竞态；新增 `saveAsImages` 多页图片导出（ZIP）。

## 0.2.0

- 新增多页：`pages` API、DesignDocument 加载 / 导出、草稿缩略图。

## 0.1.0

- 首次发布：框架无关的 MobX-State-Tree Store，供 react-editor / vue-editor 共享。
