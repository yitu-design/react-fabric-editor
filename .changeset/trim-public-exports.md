---
"@ydesign/core": minor
"@ydesign/react-editor": minor
---

收紧公开入口。`@ydesign/core` 删除 `/legacy`、旧 Handler 包装插件和内部计算函数的导出，Fabric 插件工厂不再接受 `config` 参数。`@ydesign/react-editor` 的子路径改为逐个列出，删除 `/style.css`、`/pages`、`createDemoApp` 等重复入口，以及没有使用的线条和形状配置字段。
