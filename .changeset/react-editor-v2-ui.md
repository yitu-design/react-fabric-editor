---
"@ydesign/react-editor": major
"@ydesign/core": minor
---

`@ydesign/react-editor` 默认界面改用 `@ydesign/core` v2。`createStore` 不再依赖 mobx-state-tree，设计内容统一通过 `store.editor.commands` 修改，`store.on('change')` 只在编辑、撤销和重做时通知。删除 `/canvas-view`，新增 `/hooks` 状态 Hooks、`/pages-timeline` 和 `/ui.css`。旧版 Fabric JSON 不能直接载入。

`@ydesign/core` 新增 `setFontCatalog` 命令、`updatePage` 的 `unit` / `dpi`、快捷键的 `isActive` 选项和渲染器可选的 `unmount`。
