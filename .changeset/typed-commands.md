---
"@ydesign/core": minor
"@ydesign/react-editor": minor
---

`@ydesign/core` 新增 `EditorCommands` 接口，`editor.commands` 的命令名、参数和返回值都有类型检查，自定义命令可用声明合并扩展。根入口不再导出旧 Handler 包装插件，仍可从 `/legacy` 导入。删除 `get:fabric-*` 命令。

`@ydesign/react-editor` 的 `useCommand` 按命令名推断签名，不再接受泛型参数。
