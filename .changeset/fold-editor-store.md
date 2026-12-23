---
"@ydesign/core": major
"@ydesign/react-editor": minor
---

`@ydesign/core` 公开入口改为 v2：`createEditor`、文档、命令、`FabricRenderer` 与 Fabric 插件。旧 `Editor + Handlers` 改到 `@ydesign/core/legacy`。存储只接受 schema 2.x，旧 Fabric JSON 兼容层已删除。图片滤镜全集、轮廓描边和消除笔命令写入文档。图片支持圆角；矩形和图形支持描边位置。图片描边只接受纯色，圆角图片的描边沿圆角外侧绘制。
