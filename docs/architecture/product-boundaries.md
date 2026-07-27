# 产品边界与整体架构 (RFC)

> 状态：**Accepted（边界已确认；组装层仍在收敛）**  
> 关联：[v0.2-architecture.md](./v0.2-architecture.md)（包拆分与迁移阶段）、[mobx-state-architecture.md](./mobx-state-architecture.md)（Store 内部）

---

## 1. 一句话定位

**Ydesign 是面向开发者的「嵌入式设计编辑器 SDK」：在 Fabric 之上提供可上线的画布引擎 + 可组装 UI，不是 C 端 Canva，也不是带自家模板库 / 素材库的成品 SaaS。**

集成方负责数据源、产品工作流、品牌 UI；SDK 负责画布正确性、Section 扩展机制，以及少量可替换的参考实现。

### 1.1 商业分层（与定价页一致）

| 层级 | 一句话 | 原则 |
|------|--------|------|
| **Community** | ¥0 开源 SDK | 引擎 + UI + 必备画布扩展；社区支持 |
| **Cloud & AI** | 按量（主推） | 服务端大图 / 托管 AI；有算力成本就收费 |
| **Plugins** | 按模块源码 | 进阶 / 垂直模块目录，不绑死开源核心 |
| **Enterprise** | 定制合同 | SLA、私有化、可选源码打包 |

对外定价页保持短文案（受众 · 价格 · 勾/叉）；边界长文放本文档，不堆在定价卡上。

---

## 2. 当前产品架构总览

### 2.1 运行时分层（集成方视角）

```mermaid
flowchart TB
  subgraph Biz["业务方 App · 你的产品"]
    DATA["数据源<br/>模板 / 素材 / 图床 / AI"]
    WF["工作流<br/>自动保存 · 权限 · 计费 · 路由"]
    TOP["业务壳 UI<br/>Topbar · FileMenu · Download…"]
    SEC["自定义 SidePanel Section"]
  end

  subgraph SDK["@ydesign/react-editor · 组装层"]
    WS["Workspace"]
    TB["Toolbar（可 extend）"]
    SP["SidePanel 壳 + Section 机制"]
    CORE_UI["核心面板<br/>图层 · 尺寸 · 背景 · 形状 · 文字"]
    REF["参考面板（可替换）<br/>templates · photos · upload…"]
  end

  subgraph Engine["引擎层 · 无业务 HTTP"]
    STORE["@ydesign/editor-store<br/>Store + 选区/页/UI 状态"]
    CORE["@ydesign/core<br/>Editor + Handlers + Fabric"]
  end

  subgraph Infra["react-editor 内置 UI 基础设施"]
    UI["shadcn 组件"]
    TOK["语义 CSS 变量"]
  end

  TOP --> WS
  TOP --> STORE
  SEC --> SP
  DATA --> SEC
  WF --> STORE

  WS --> STORE
  TB --> STORE
  SP --> CORE_UI
  SP --> REF
  CORE_UI --> STORE
  REF --> STORE

  STORE --> CORE
  WS -.-> UI
  TB -.-> UI
  SP -.-> UI
  UI --> TOK
```

**读图要点：**

1. 箭头向下 = 依赖方向：业务用 SDK，SDK 用引擎，引擎不回调业务。
2. `Topbar` / `Project` **不属于** SDK 契约（0.5.0 起已移出包出口）；示例在 `apps/demo` 与 `create-ydesign` 模板。
3. SidePanel 里「参考面板」与「核心面板」同仓，但**产品契约只保证 Section 机制 + 画布 API**，不保证默认模板数据源长期稳定。

### 2.2 仓库包依赖（技术视角）

```mermaid
flowchart TB
  CORE["@ydesign/core<br/>含规划中的 /node 无头导出"]
  ESTORE["@ydesign/editor-store"]
  UI["内置 shadcn 组件<br/>+ 语义 CSS 变量"]
  RE["@ydesign/react-editor"]
  VE["@ydesign/vue-editor<br/>规划中"]
  BUNDLE["react-editor-bundle<br/>规划中"]
  DEMO["apps/demo · create-ydesign 模板<br/>业务参考实现"]

  CORE --> ESTORE
  ESTORE --> RE
  CORE --> RE
  UI --> RE
  ESTORE -.-> VE
  RE -.-> BUNDLE
  RE --> DEMO
  ESTORE --> DEMO
```

目标包清单与阶段规划见 [v0.2 §3–§5](./v0.2-architecture.md)。

### 2.3 Store vs Handler（调用心智）

```mermaid
flowchart LR
  UI["业务 / Toolbar / Section"]
  S["store.*"]
  H["store.editor?*Handler"]
  F["Fabric Canvas"]

  UI --> S
  UI --> H
  S -->|"高频薄封装<br/>addElement / set / loadJSON"| H
  H --> F
```

| 层 | 职责 | 典型 API |
|----|------|----------|
| **Store** | UI/会话状态 + JSON I/O + 少量便利写入 | `activePage`、`selectedElements`、`loadJSON`、`addElement`、`set`、`setScale` |
| **Handler** | 画布算法真实来源 | `zoomHandler`、`historyHandler`、`layerHandler`、`guidelineHandler`、`inpaintHandler` |
| **禁止** | 业务 HTTP / OSS / 自动保存写进 Store 或 Handler | — |

详细决策表：[react-editor README · Store vs Handler](../../packages/react-editor/README.md#store-vs-handler)、[mobx-state-architecture.md §4.1](./mobx-state-architecture.md)。

---

## 3. 各层「应该 / 不应该」

| 层级 | 应该专注 | 不应该做 |
|------|----------|----------|
| **core** | Fabric 封装、Handler、渲染与交互 | UI、远端接口、模板列表 |
| **editor-store** | 通用 Store、JSON、便利写入、桥接 Handler | 自动保存、OSS、路由、计费 |
| **react-editor** | Workspace / Toolbar / SidePanel 壳、Section 扩展、核心画布面板 | 绑定唯一后端；把 Topbar/Project 当稳定契约 |
| **react-editor 内置 UI** | shadcn 组件、无业务语义的控件与语义 CSS 变量 | 编辑器领域逻辑 |
| **业务方 / demo / 模板** | 数据源、工作流、品牌 Topbar、垂直场景 | 重写撤销/图层/吸附等画布底层 |

---

## 4. SidePanel：核心 vs 参考

判断标准：**主要在操作画布对象/属性，还是在拉取业务数据？**

| Section | 分类 | 长期方向 |
|---------|------|----------|
| `layers` / `size` / `background` / `shapes` | **核心** | 留在 SDK |
| `text` | **半核心** | 留 UI；字体源可替换 |
| `inpaint` | **半核心** | 能力在 Handler；面板可替换 |
| `upload` / `templates` / `photos` | **参考实现** | 集成方自建；SDK 仅作示例 |
| `idphoto` 等垂直场景 | **参考 / 可选包** | 不宜长期占默认入口 |

```tsx
// 推荐：只组装核心 + 自家业务面板
<SidePanel
  store={store}
  sections={[MyTemplatesSection, TextSection, ShapesSection, LayersSection]}
/>
```

---

## 5. 发版与依赖边界

| 改动类型 | 是否必须发 `react-editor` |
|----------|---------------------------|
| 只改内置 shadcn 组件或语义 CSS 变量 | 是（它们随 `react-editor` 一同发布） |
| 只改参考 Section 默认数据行为 | 严格可不发；若下游依赖默认行为则应发并写明 |
| Store / Handler / Workspace 行为 | 是（对应包 + changeset） |
| `apps/demo` / 脚手架模板业务代码 | 跟各自发版/模板版本，**不是** SDK 契约变更 |

---

## 6. 现状与不合理处（意见）

以下按「会误导集成方 / 拖累演进」优先级排列，供后续收敛参考。

### 6.1 高优先级（建议尽快对齐文档与默认行为）

| 问题 | 为何不合理 | 建议 |
|------|------------|------|
| **默认仍导出完整 `DEFAULT_SECTIONS`（含 templates/photos 等）** | 与「SDK 不做成品 SaaS」的定位冲突；新人会把默认模板 API 当官方能力 | `DEFAULT_SECTIONS` 收缩为核心面板；业务面板挪到 `examples/` 或 `/side-panel/examples`；脚手架生成「核心 + 空 MyTemplates」 |
| **文档/skill 已写清边界，运行时默认仍偏「全家桶」** | 边界只停留在 RFC，默认路径教人做错抽象 | 公开 docs 的 Quick Start 以「最小核心组装」为主路径；全家桶降为「完整演示」 |
| **Store 上 convenience 与 Handler 能力重叠且不一致** | `setScale`≠真实 zoom；`selectElements`≠画布选区；部分 stub 空实现 | 新 API 尽量只挂 Handler；Store 便利方法要么完整委托 Handler，要么标 `@deprecated` / 文档禁止；禁止再加空 stub |

### 6.2 中优先级（架构债，可分期）

| 问题 | 为何不合理 | 建议 |
|------|------------|------|
| **参考实现与核心 UI 同目录、同包入口** | 边界在文档里，代码结构看不出「可删」 | 目录物理拆分：`side-panel/core/*` vs `side-panel/examples/*`；examples 可不打进默认主入口 |
| **`createStore` 仍在 `react-editor`，目标在 `editor-store`** | 跨框架复用与「引擎无 React」叙事不完整 | 按 v0.2 Phase 1 完成抽离；`react-editor` 只 re-export |
| **v0.2 目标图与仓库现状有时间差**（vue-editor / node / bundle 未落地） | 读者把目标图当已交付 | 目标图标注「已交付 / 进行中 / 规划」；对外 README 只写已发布包 |
| **`react-editor` 契约表仍常写「含 Topbar / project」** | 与 0.5.0 已下沉事实矛盾 | 一切对内 RFC / skill 统一改为「Topbar 属业务层」 |

### 6.3 低优先级（可接受的过渡态）

| 问题 | 说明 |
|------|------|
| demo 里仍有完整业务 Topbar | **正确**：产品演示就应该在 app 层，不是架构错误 |
| upload 默认 base64 | 参考实现可接受，但必须在 UI/文档标明「生产请换 OSS」 |
| inpaint 面板依赖外部推理 | 面板可留作半核心示例，推理 URL 必须由集成方注入 |

### 6.4 设计原则（后续改动的准入）

1. **画布正确性 > 面板齐全**：宁可默认面板少，也不要默认绑死业务 API。  
2. **扩展点稳定，示例易变**：`Section` 类型、`store`/`handler` API 走 semver；示例面板可破坏性更新。  
3. **业务不回流 SDK**：自动保存、COS、计费、证件照排版策略不得进 `core` / `editor-store`。  
4. **一条调用路径**：同一能力不要长期并存两套「半真半假」的 Store / Handler API。

---

## 7. 路线图（与实现状态）

### 7.1 产品 / SDK 主线

| 阶段 | 内容 | 状态 |
|------|------|------|
| **Done** | 文档明确核心 vs 参考；Topbar/Project/业务面板从 SDK 出口下沉（0.5.0） | ✅ |
| **Done** | 编辑器多页模式 **M0–M3 MVP 已完成**（见 [multi-page-scenes.md](./multi-page-scenes.md)）：加载/导出、旧单页兼容、CRUD、缩略图、草稿与切页历史状态 | ✅ 2026-07-17 · npm `0.6.0` |
| **Done** | 多页切页时裁剪状态泄漏修复 | ✅ 2026-07-20 · 待发 `0.4.1` / `0.2.1` / `0.7.0` |
| **Done** | `react-editor`、demo、`create-ydesign` 迁移至内置 shadcn 组件与语义 CSS 变量；旧 UI 包下线 | ✅ 2026-07-19 · 待发 `0.7.0` |
| **Now** | **0.7.0 发版**：版本已 bump，待 `pnpm release` + git tag | 进行中 |
| **Now** | 分层图 + Store/Handler 心智；对外表述收敛；文档站可用性打磨 | 进行中 |
| **Next** | `DEFAULT_SECTIONS` 默认集 = 核心面板；示例面板物理拆分 | 规划 |
| **Next** | `createStore` → `@ydesign/editor-store`；脚手架「核心 + 空模板占位」 | 规划（对齐 v0.2） |
| **Next** | 多页 M4/M5：跨页剪贴板、拖拽排序、多页 PDF / PNG ZIP | 规划 |
| **Later** | `@ydesign/core/node` 无头导出；信号驱动的 `vue-editor`；可选 `idphoto` 包 | 规划 |

### 7.2 AI 结合轨道（日常排期）

> 原则：**SDK 提供「可被 AI 驱动」的画布 API 与扩展点；模型 / Key / 推理部署留在集成方。**  
> 不把某一家大模型或官方 SaaS 聊天做成产品核心。

| 优先级 | 主题 | 交付物 | 估时体感 | 状态 |
|--------|------|--------|----------|------|
| **P0 · Now** | AI 友好文档 + Agent Skill 外露 | 公开 docs 增加「AI 接入」页（提示词→JSON→`loadJSON`、文案改写→`store.set`、消除笔→mask API）；保证 `.agents/skills/react-editor` 与 README 同步可被 Cursor 等直接用 | 3–5 天 | 规划 |
| **P0 · Now** | 可复制的 AI Demo | `apps/demo` 或 docs demo：① Text AI 改写 ② AI 抠图/消除（mock + 自备 endpoint）③ 「自然语言生成简单版面」最小 PoC | 1–2 周 | 规划 |
| **P1 · Next** | AI 契约薄层（可选包或文档协议） | 定义 `AiProvider` 形状：`rewriteText` / `generateLayoutJSON` / `removeBackground` / `inpaint`；demo 里给 OpenAI-兼容 HTTP 示例；**不**进 `core` | 1–2 周 | 规划 |
| **P1 · Next** | 画布工具对 Agent 更友好 | JSON schema / TypeScript 类型导出写清；错误信息可机读；`toJSON`/`loadJSON` 稳定性承诺写进 semver 说明 | 持续 | 规划 |
| **P2 · Later** | 服务端导出服务 AI 流水线 | `@ydesign/core/node`：Agent 生成 JSON → Node 出 PNG/PDF（批处理、无头） | 对齐 v0.2 Phase 5 | 规划 |
| **P2 · Later** | 社区与分发 | npm 关键词 / README「AI」段落；Cursor skill 或规则包公开；Discussions「AI Ideas」分区；英文 Quick Start（AI builders） | 持续 | 规划 |

**非目标（AI）：**

- ❌ SDK 内置并强依赖某一 LLM SDK  
- ❌ 在 `editor-store` / `core` 写死 prompt 与计费逻辑  
- ❌ 先做完整「对话式 Canva」——优先「可编程画布 + 插件式 AI」

### 7.3 要让 AI 圈更多人用：该做什么（分析）

AI 圈开发者 / 创业团队关心三件事：**能不能接自家模型、一天能不能跑通、能不能进生产流水线。**  
因此获客顺序应是「看得见的 PoC → 可复制的接入契约 → 无头导出 → 社区存在感」，而不是先堆聊天 UI。

```mermaid
flowchart LR
  A["发现：README / Skill / Demo"] --> B["5 分钟：create-ydesign + AI 示例"]
  B --> C["接自家 API：AiProvider 契约"]
  C --> D["生产：JSON ↔ 画布 ↔ 导出"]
  D --> E["口碑：Showcase / Discussions"]
```

| 环节 | 你需要交付什么 | 为什么 AI 圈会关心 |
|------|----------------|-------------------|
| **定位话术** | 「Canvas SDK for AI products」：Agent / Copilot 出稿后可进可编辑画布，不是又一个 ChatGPT 皮肤 | 与竞品（纯聊天、纯图像 API）错位 |
| **最小故事 3 条** | 改文、抠图/消除、生成简版 JSON 版面 | 覆盖 Text / Image / Layout 三类常见 Agent 动作 |
| **扩展点稳定** | Section / Toolbar / `setAPI` / Handler 文档化 | 他们要嵌进自家前端，不能绑死你的后端 |
| **机器可读契约** | TS 类型、JSON schema、Skill | Cursor / Claude Code / 自建 Agent 才能可靠调用 |
| **无头导出** | `@ydesign/core/node` 或云渲染 | Agent 批量出图、不需要浏览器 |
| **分发渠道** | 英文 docs、npm、GitHub Discussions、Showcase 征稿 | AI 工具作者多数先搜英文 + GitHub |
| **信任** | 开源边界清晰、semver、不锁模型 | AI 创业团队怕被供应商绑架 |

**建议排期节奏（可按月滚动）：**

| 月份重心 | 做完就算「这一圈够用」 |
|----------|------------------------|
| **M1** | AI 文档页 + Skill 外链 + 1 个 Text AI demo | Cursor 用户能按 skill 生成接入代码 |
| **M2** | 抠图/消除 self-host 示例 + AiProvider 接口草约 | 集成方可换模型而不改画布代码 |
| **M3** | 自然语言→简单 JSON layout PoC（可限几种模板结构） | 有「Agent → 画布」可传播 Demo |
| **M4+** | node 无头链路；Showcase 收 1～2 个 AI 产品案例 | 进入「被别人挂官方案例」阶段 |

---

## 8. 非目标

- ❌ SDK 内维护「官方模板库 / 素材库」作为产品能力  
- ❌ 把特定客户的 OSS / AI 写进 `core` 或 `editor-store`  
- ❌ 强迫所有人使用 `setAPI('templateList', …)` 式默认后端  
- ❌ 在核心包装满垂直行业面板  
- ❌ 把 demo Topbar 再 recouple 进 `@ydesign/react-editor` 主入口  

---

## 9. 相关阅读

- [侧面板 · 自定义 Section](../../apps/docs/docs/side-panel/custom-section.md)
- [Store vs Handler（对外）](../../packages/react-editor/README.md#store-vs-handler)
- [v0.2 架构重构](./v0.2-architecture.md)
- [项目进度与发版状态](./project-status.md)
- [MobX 状态架构](./mobx-state-architecture.md)
- [多页模式实现说明](./multi-page-scenes.md)
