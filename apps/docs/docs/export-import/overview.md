---
title: 导出与导入
sidebar_position: 1
---

# 导出与导入

设计稿的读写与出图都集中在这里。JSON 负责「状态往返」；图片 / PDF / 云渲染负责「交付物」。

## 我该看哪篇？

| 需求 | 文档 |
|------|------|
| 保存 / 恢复设计稿（JSON） | [Store · 场景与导入导出](../store-api/scenes) |
| 客户端导出 PNG / JPEG / WebP | [同上 · 导出图片](../store-api/scenes#导出图片png--jpeg--webp) |
| 客户端导出 PDF | [PDF 导出](./pdf-export) |
| 大尺寸 / 高清超出浏览器限制 | [大尺寸 & 高清导出](./hd-exports) |
| 托管服务端出图（按量） | [云渲染 API](./cloud-render-api) |
| 自建 Node 无头渲染 | [服务端图像生成](./node-render) |
| Photoshop PSD → 可编辑稿（规划中） | [PSD 导入](./psd-import) |

## 两条路径

```text
编辑器（浏览器）
  ├─ store.toJSON() / loadJSON()     → 存盘、协同、模板
  ├─ store.toDataURL() / saveAsPDF() → 预览、小图、轻量交付
  └─ 云渲染 / Node                    → 大图、批量、印刷级
```

开源 SDK 已覆盖客户端导入导出；**超大图与批量出图**请走云或自建服务端（见定价页 Cloud & AI）。
