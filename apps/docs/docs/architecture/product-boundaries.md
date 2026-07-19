---
id: product-boundaries
title: 产品边界
sidebar_position: 2
---

# 产品边界：SDK 专注什么，业务方负责什么

Ydesign 的定位是 **画布编辑器 SDK**，不是带官方模板库 / 素材库的成品 SaaS。

```mermaid
flowchart TB
  subgraph Biz["你的业务 App"]
    DATA["模板 / 素材 / 图床 / AI"]
    WF["自动保存 · 权限 · 计费"]
    TOP["Topbar · Project（业务壳）"]
    SEC["自定义 SidePanel Section"]
  end

  subgraph SDK["@ydesign/react-editor"]
    WS["Workspace · Toolbar · SidePanel 壳"]
    CORE_UI["核心面板：图层 / 尺寸 / 背景 / 形状…"]
    REF["参考面板：templates / photos / upload（可替换）"]
  end

  subgraph Engine["引擎（无业务 HTTP）"]
    STORE["@ydesign/editor-store"]
    CORE["@ydesign/core · Handlers"]
  end

  TOP --> WS
  SEC --> SDK
  DATA --> SEC
  WF --> STORE
  WS --> STORE
  CORE_UI --> STORE
  REF --> STORE
  STORE --> CORE
```

**要点：** Topbar / 自动保存 / 模板数据源属于业务层（`apps/demo`、脚手架模板可参考）；SDK 契约是画布 API + Section 扩展机制。

:::info Store vs Handler
日常写入优先 `store.addElement` / `store.set` / `store.loadJSON`；真实缩放、历史、对齐、裁剪、消除笔等走 `store.editor?.xxxHandler`。详见包 README 的 Store vs Handler 一节。
:::

---

## SDK 应该专注什么

| 能力 | 包 | 例子 |
|------|-----|------|
| 画布渲染与交互 | `@ydesign/core` | 选中、吸附、标尺、历史、裁剪、滤镜、消除笔 Handler |
| 编辑器状态 | `@ydesign/editor-store` | `addElement`、`set`、`loadJSON`、`toJSON` |
| 可组装的 UI 壳子 | `@ydesign/react-editor` | Workspace、Toolbar、SidePanel、Section 扩展机制 |
| 内置 UI 基础设施 | `@ydesign/react-editor` | shadcn 组件、Button、Input、Modal、ColorPicker 与语义 CSS 变量 |

**目标**：无论你做海报工具、T 恤定制、证件照还是企业内部物料系统，都能通过同一套 **画布 API** 适配，而不是被 SDK 内置的业务面板绑死。

---

## 业务方应该自己实现什么

以下能力强烈建议由**集成方**实现，而不是依赖 SDK 默认面板：

| 场景 | 为什么 |
|------|--------|
| **模板中心** | 模板数据在你自己的 CMS / 数据库，列表 UI 也是品牌的一部分 |
| **素材 / 图库** | Unsplash、企业图库、电商 SKU 图各不同 |
| **上传与存储** | 必须接自家 OSS / S3 / COS，默认 base64 仅适合 Demo |
| **证件照 / 垂直行业工作流** | 强业务属性，不适合作为通用 SDK 默认能力 |
| **自动保存 / 项目列表** | 参考 `project.ts`，按你的后端协议 fork |

典型做法：写一个自定义 `Section`，在 `Panel` 里拉你的 API，选中后调用 `store.loadJSON()` 或 `store.addElement()` 写入画布。详见 [自定义 Section](../side-panel/custom-section)。

---

## 内置 SidePanel：核心 vs 参考实现

`DEFAULT_SECTIONS` 里同时包含两类面板，用途不同：

### 核心面板（偏画布能力，建议保留）

| Section | 说明 |
|---------|------|
| `layers` | 图层顺序、显隐、锁定 |
| `size` | 画布尺寸 |
| `background` | 画布背景 |
| `shapes` | 基础形状注入 |
| `text` | 文字注入与样式（字体源可替换） |

### 参考实现（Demo / 接入示例，生产环境建议替换）

| Section | 说明 |
|---------|------|
| `templates` | 示例：从接口拉模板列表 → `store.loadJSON()`。**请自建 Section 接你的模板库。** |
| `photos` | 示例：素材网格。**请对接你自己的图库。** |
| `upload` | 示例：本地转 base64。**请接 OSS 并自建上传面板。** |
| `idphoto` | 证件照垂直场景 Demo，`visibleInList: false` |
| `inpaint` | 消除笔工作流 UI；画布能力在 `InpaintHandler`，面板可替换 |

:::tip 发版与依赖
shadcn 组件与语义 CSS 变量内置在 `react-editor` 中；修改这些 UI 基础设施时，随 `react-editor` 一同发布，无需安装或发布独立 UI 包。

只改 `templates-panel` 等参考实现时，同样**不必**为了 SDK 契约而发 `react-editor`；你的业务代码应放在自己的 Section 里。
:::

---

## 推荐集成模式

### 1. 收缩默认面板，插入业务 Section

```tsx
import {
  SidePanel,
  TextSection,
  ShapesSection,
  LayersSection,
  BackgroundSection,
} from '@ydesign/react-editor/side-panel';

const MyTemplatesSection = {
  name: 'templates',
  Tab: /* ... */,
  Panel: observer(({ store }) => (
    <MyTemplateList onSelect={data => store.loadJSON(data)} />
  )),
};

<SidePanel
  store={store}
  sections={[
    MyTemplatesSection,
    TextSection,
    ShapesSection,
    BackgroundSection,
    LayersSection,
  ]}
  defaultSection="templates"
/>;
```

### 2. 画布操作：Store 便利 + Handler 引擎

```ts
// 加载设计稿 / 插入素材 / 改属性 —— Store
await store.loadJSON(templateJson);
store.addElement({ type: 'image', src: url, left: 0, top: 0, width: 800, height: 600 });
store.set({ fill: '#171717' }, store.selectedElements[0]);

// 真实缩放 / 历史 / 高级图层 —— Handler
store.editor?.zoomHandler.zoomIn();
store.editor?.historyHandler.undo();
store.editor?.layerHandler.alignLeft();
```

### 3. 复用 UI 积木，不复用业务数据源

- [`<ImagesGrid />`](../side-panel/utils-api)：网格 + 懒加载布局，**数据由你传入**
- [`SectionTab`](../side-panel/custom-section#sectiontab-说明)：与内置 Tab 风格一致
- `@ydesign/react-editor` 内置 shadcn 组件：通用表单与反馈能力，样式由语义 CSS 变量驱动

---

## 路线图（公开承诺）

| 阶段 | 内容 |
|------|------|
| **已完成（2026-07-19）** | `react-editor`、demo、`create-ydesign` 已迁移至内置 shadcn 组件与语义 CSS 变量；旧 UI 包下线 |
| **当前** | 文档明确边界；参考 Section 保留在包内便于 Demo；打磨接入体验 |
| **近期** | 默认 `DEFAULT_SECTIONS` 收缩为「核心面板」；模板/素材示例迁至 examples |
| **近期** | **多页模式 M0–M3 已落地**：`pages` + `<Pages />` + `toDocumentJSON`（见仓库 `docs/architecture/multi-page-scenes.md`） |
| **近期（AI）** | 公开「AI 接入」文档 + 可复制 Demo（改文 / 消除-抠图 / 简版 layout JSON）；扩展点保持模型无关 |
| **后续** | 跨页剪贴板 / 多页 PDF；`create-ydesign` 默认「核心 Section + 空白模板占位」；`@ydesign/core/node` 无头导出 |

有想法？欢迎 [GitHub Discussions](https://github.com/yitu-design/react-fabric-editor/discussions)。

---

## 下一步

- 👉 [侧面板概览](../side-panel/overview)
- 👉 [自定义 Section](../side-panel/custom-section)
- 👉 [内置面板详解](../side-panel/builtin-sections)
- 👉 [定制化](../customizations)
