---
id: psd-import
title: PSD 导入
sidebar_position: 6
---

# PSD 导入

将 Photoshop `.psd` 文件转换成可继续编辑的 Ydesign 设计稿。

> 🚧 **Beta**：`@ydesign/psd-import` 已在仓库中落地初版（`packages/psd-import`），API 仍可能调整。文字层与位图层可转成设计 JSON；矢量 / 智能对象 / 高级效果仍在完善。

`@ydesign/psd-import` 负责把 PSD 解析成 **Ydesign 设计 JSON**（与 `store.loadJSON()` / Fabric 画布使用的同一套结构）：文字仍是可编辑文字，矢量尽量保留为矢量，位图层变成图片。

**Beta 预期：** 首发会覆盖常见图层类型；复杂智能对象、高级效果、部分混合模式可能需要栅格化或降级。欢迎用真实 PSD 反馈问题，帮助我们迭代。

---

## 安装

```bash
pnpm add @ydesign/psd-import
# 或
npm install @ydesign/psd-import
```

> 仓库内开发：`pnpm --filter @ydesign/psd-import build`。Node 环境解码位图需额外安装 `canvas`，并在调用前执行 `import 'ag-psd/initialize-canvas'`。
---

## 基本用法

`psdToJson` 接收 PSD 的 `ArrayBuffer` / `Uint8Array`，返回一份可直接交给 Store 的设计 JSON。

```ts
import { psdToJson } from '@ydesign/psd-import';

const json = await psdToJson({ psd: buffer });

// 载入编辑器
store.loadJSON(json);
```

返回值对齐设计 JSON（`{ width, height, fonts, pages, unit, dpi, ... }`），可被 `@ydesign/react-editor` 的 [`store.loadJSON`](../store-api/scenes) 直接消费。

---

## 浏览器示例

从 `<input type="file">` 读取字节：

```ts
import { psdToJson } from '@ydesign/psd-import';

async function handleFileUpload(file: File) {
  const buffer = await file.arrayBuffer();
  const json = await psdToJson({ psd: buffer });
  store.loadJSON(json);
}
```

适合「用户上传 PSD → 打开编辑」的产品流程。解析全程在本地完成，**不会把文件上传到 Ydesign 服务器**。

---

## Node.js 示例

从磁盘读取：

```ts
import { readFile } from 'node:fs/promises';
import { psdToJson } from '@ydesign/psd-import';

const buffer = await readFile('./design.psd');
const json = await psdToJson({ psd: buffer });

// 写入模板库、批量转 JSON、或再交给云渲染 / Node 出图
```

适合后台批量转换、模板入库、CI 流水线。大文件优先走 Node（内存上限更高）。

---

## 工作原理

目标不是把 PSD「压成一张图」，而是尽量把图层映射成 **彼此独立、可再编辑** 的 Ydesign 元素：

| PSD 图层 | 映射结果 |
|----------|----------|
| **文字层** | 可编辑文本：字族、字重、样式、字号、颜色、对齐、行高、字距等尽量保留 |
| **形状 / 矢量层** | SVG / 矢量元素：填充、渐变、描边尽量保留 |
| **位图 / 栅格层** | 图片元素。若图层效果（渐变叠加、色相/饱和度、亮度对比度等）无法用 schema 原生表达，会把效果**烘焙进该层像素**，其余图层仍保持独立 |
| **蒙版 / 组效果** | 应用到下层内容，避免整份文档被压扁 |
| **混合模式** | schema 支持的直接透传；不支持的模式只对依赖图层做局部扁平化 |

PSD 自带的合成预览图**不会**作为最终稿使用——每个元素应尽量保持可选中、可编辑。

---

## 平台支持

| 环境 | 支持 |
|------|------|
| 浏览器（客户端） | ✅ 规划支持 |
| Node.js（服务端） | ✅ 规划支持 |

处理在本地完成，不依赖外部渲染服务。若你后续要出高清图，可把得到的 JSON 交给 [云渲染 API](./cloud-render-api) 或 [服务端图像生成](./node-render)。

---

## 错误处理（规划）

解析失败时，导入器会抛出带结构化字段的 `Error`，大致形态：

```ts
try {
  const json = await psdToJson({ psd: buffer });
  store.loadJSON(json);
} catch (err) {
  // err.code === 'IMPORT_FAILED'
  // err.details?.format === 'psd'
  // err.cause → 底层解析错误
  console.error(err);
}
```

具体错误码会在包发布时写入 changelog / README，并尽量与其它导入包保持一致。

---

## 相关导入 / 导出

| 能力 | 说明 |
|------|------|
| [PDF 导出](./pdf-export) | 客户端 / 服务端出 PDF |
| [大尺寸 & 高清导出](./hd-exports) | 印刷级分辨率 |
| [云渲染 API](./cloud-render-api) | 托管服务端出图 |
| SVG / PDF 导入 | 后续单独成包，与 PSD 导入并列 |

---

## 常见问题

### 导入结果和 PS 里不完全一样？

- 导入前可先简化 PSD：合并无用组、栅格化复杂智能对象
- 3D 图层、视频层、复杂图层组合（Layer Comp）等高级特性**不在首批支持范围**
- 打开浏览器 / Node 控制台，查看警告信息

### 字体丢失或回退？

- 导入 JSON 里字体按 **字族名** 引用；渲染环境若未安装 / 未加载对应字体，会回退到默认字体
- 出图前请用 `store.addFont` / 云渲染的 `fonts` 字段把字体 URL 声明完整，参见 [字体一致性](../misc/fonts-consistency)

### 文件很大？

- 几百 MB 以内的 PSD，浏览器通常还能解析；超大文件或批量任务请在 **Node.js** 中调用 `psdToJson()`
- 导入后再导出高清图时，注意浏览器 canvas 上限，必要时走 [云渲染](./cloud-render-api)

### 和 Fabric 的关系？

- `@ydesign/psd-import` 只负责 **PSD → 设计 JSON**
- 真正上画布由 `@ydesign/core`（Fabric）+ `@ydesign/react-editor` 的 `loadJSON` 完成
- 这样浏览器与 Node 可以共用同一份解析结果，不必各写一套转换

---

## 路线图

| 阶段 | 内容 |
|------|------|
| 现在 | 仓库内 `@ydesign/psd-import` 初版：文字 / 位图；可 `store.loadJSON` 接入 |
| 包首发 | npm 发布；完善矢量与蒙版 |
| 后续 | 更完整的效果与混合模式、智能对象策略、与模板库打通 |

有 PSD 样例或业务场景，欢迎通过 [定价页](/pricing) 或社区渠道反馈，我们会优先覆盖高频用例。
