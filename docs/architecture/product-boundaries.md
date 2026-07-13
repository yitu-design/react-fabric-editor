# 产品边界与分层职责 (RFC)

> 状态：**Accepted（方向已确认，分阶段落地）**
> 关联文档：[v0.2-architecture.md](./v0.2-architecture.md)、[mobx-state-architecture.md](./mobx-state-architecture.md)

---

## 1. 核心结论（一句话）

**Ydesign 卖的是「画布能力 + 可组装的编辑器骨架」，不是「带自家模板库 / 素材库 / 业务工作流的成品 SaaS」。**

数据源、模板中心、图库对接、证件照排版等业务面板，应由**集成方**按自己的产品实现；`@ydesign/react-editor` 提供 Section 机制、画布 Store API 与少量**参考实现**即可。

---

## 2. 分层职责

```
┌─────────────────────────────────────────────────────────────┐
│  业务方（你的 App）                                           │
│  · 模板库 / 素材库 / 图床 / AI 接口                           │
│  · 自定义 SidePanel Section（Templates、Photos、Brand…）      │
│  · Project：自动保存、路由、权限、计费                          │
└───────────────────────────┬─────────────────────────────────┘
                            │ 自定义 Section + store API
┌───────────────────────────▼─────────────────────────────────┐
│  @ydesign/react-editor（组装层 · 可裁剪）                      │
│  · Workspace / Toolbar / SidePanel 壳子                       │
│  · 画布级通用面板：图层、尺寸、背景（偏编辑器能力）              │
│  · 参考 Section：templates / photos / upload 等（可替换/移除） │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│  @ydesign/editor-store + @ydesign/core                      │
│  · 画布状态、元素 CRUD、历史、导出、Handler 能力               │
│  · **不含**任何远端数据源约定                                  │
└─────────────────────────────────────────────────────────────┘
```

| 层级 | 应该专注什么 | 不应该做什么 |
|------|-------------|-------------|
| **core** | Fabric 封装、Handler、渲染与交互算法 | UI、业务接口、模板列表 |
| **editor-store** | 通用 Store：`addElement` / `set` / `loadJSON` / `toJSON`… | 自动保存、OSS 上传、模板 API |
| **react-editor** | 编辑器 UI 骨架 + 画布操作入口 + Section 扩展点 | 绑定特定后端、维护「唯一正确」的业务面板 |
| **业务方** | 数据源、工作流、品牌 UI、权限 | 重复实现撤销重做、图层、吸附等画布底层 |

---

## 3. SidePanel：核心 Section vs 业务 Section

当前 `DEFAULT_SECTIONS` 里的 10 个面板，按**产品边界**划分如下：

| Section | 分类 | 说明 | 长期方向 |
|---------|------|------|----------|
| `layers` | **核心** | 图层顺序、显隐、锁定 — 画布结构操作 | 保留在 SDK |
| `size` | **核心** | 画布尺寸 — 编辑器基础能力 | 保留在 SDK |
| `background` | **核心** | 画布背景色/渐变 — 画布级属性 | 保留在 SDK |
| `shapes` | **核心** | 基础形状注入 — 依赖 core 图形能力 | 保留（清单可配置） |
| `text` | **半核心** | 文字注入与样式 — 强依赖画布文字能力 | 保留 UI，字体源可替换 |
| `upload` | **参考实现** | 默认 base64，生产应接自家 OSS | 文档引导自建 Section |
| `templates` | **参考实现** | 默认接 Ydesign 模板 API 示例 | **业务方自建**，SDK 提供示例 |
| `photos` | **参考实现** | 默认素材列表示例 | **业务方自建** |
| `idphoto` | **参考实现** | 证件照垂直场景 Demo | 移出默认包或独立 optional 包 |
| `inpaint` | **半核心** | 依赖 `InpaintHandler` 的画布能力 | 保留能力；面板 UI 可替换 |

**判断标准**：这个面板主要是在**操作画布对象/画布属性**，还是在**拉取/展示业务侧数据**？

- 前者 → SDK 核心或半核心
- 后者 → 参考实现，集成方用 [自定义 Section](../../apps/docs/docs/side-panel/custom-section.md) 替换

---

## 4. 对发版策略的影响

### 4.1 只改 `ui-react`（如 `Input.allowClear`）

- **可以只发 `@ydesign/ui-react` patch**，不必 bump `react-editor`
- 已发布 `react-editor` 的 `"@ydesign/ui-react": "^0.1.x"` 会在**新安装**时解析到最新 patch

### 4.2 只改参考 Section（如 `templates-panel.tsx`）

- **严格来说也可以不发 `react-editor`** — 该文件属于参考实现，不是 SDK 契约
- 只有当你的**下游用户直接依赖**内置 `TemplatesSection` 的默认行为时，才需要发 `react-editor` 告知变更
- **推荐做法**：业务改动写在集成方仓库；SDK 内参考实现更新频率可以降低

### 4.3 改了 Store API / Handler / Workspace 行为

- **必须**发 `core` / `editor-store` / `react-editor` 中受影响的包，并写 changeset

---

## 5. 集成方推荐做法

### 5.1 不要依赖默认 `TemplatesSection`

```tsx
import { SidePanel, TextSection, ShapesSection, LayersSection } from '@ydesign/react-editor/side-panel';

const MyTemplatesSection: Section = {
  name: 'templates',
  Tab: /* 你的 Tab */,
  Panel: observer(({ store }) => (
    <MyTemplateGrid
      onSelect={json => store.loadJSON(json)}
    />
  )),
};

<SidePanel
  store={store}
  sections={[MyTemplatesSection, TextSection, ShapesSection, LayersSection]}
  defaultSection="templates"
/>;
```

### 5.2 画布操作只走 Store / Handler

| 需求 | 推荐 API |
|------|----------|
| 加载模板/设计稿 | `store.loadJSON(data)` |
| 插入图片 | `store.addElement({ type: 'image', src, ... })` |
| 改元素属性 | `store.set({ fill: '#f00' }, element)` |
| 简单图层排序 | `store.moveElementsUp/Down/Top/Bottom(ids)` |
| 高级图层 | `store.editor?.layerHandler` |
| 撤销重做 | `store.editor?.historyHandler` |
| 真实缩放 | `store.editor?.zoomHandler` |
| AI 消除笔 | `store.editor?.inpaintHandler` + 自建推理接口 |

完整决策表见 [react-editor README · Store vs Handler](../../packages/react-editor/README.md#store-vs-handler)。

### 5.3 可复用的 UI 积木（非业务）

- `<ImagesGrid />`：懒加载网格布局，**不负责**拉数据
- `Section` / `SectionTab`：侧栏 Tab 壳子
- `@ydesign/ui-react`：Button、Input、Modal 等通用组件

---

## 6. 路线图（与 v0.2 对齐）

| 阶段 | 内容 | 状态 |
|------|------|------|
| **Now** | 文档明确「核心 vs 参考 Section」；集成指南强调自建模板/素材面板 | 本文档 |
| **Next** | `DEFAULT_SECTIONS` 默认集收缩为「核心面板」；业务 Section 迁至 `examples/` 或 optional 入口 | 规划中 |
| **Later** | `create-ydesign` 模板生成「仅核心 Section + 空白 MyTemplatesSection 占位」 | 规划中 |
| **Later** | `idphoto` / 重度垂直场景独立为 `@ydesign/react-editor-idphoto` 等 optional 包 | 可选 |

---

## 7. 非目标（明确不做）

- ❌ 在 SDK 内维护「官方模板库 / 素材库」作为产品能力
- ❌ 把特定客户的 OSS / AI 接口写进 `core` 或 `editor-store`
- ❌ 强迫所有集成方使用 `setAPI('templateList', …)` 默认后端
- ❌ 为每个垂直行业（证件照、电商、印刷）在核心包内堆面板

---

## 8. 相关阅读

- 公开文档：[产品边界（集成方）](../../apps/docs/docs/architecture/product-boundaries.md)
- [侧面板概览](../../apps/docs/docs/side-panel/overview.md)
- [自定义 Section](../../apps/docs/docs/side-panel/custom-section.md)
- [v0.2 架构重构](./v0.2-architecture.md) §5 各包契约
