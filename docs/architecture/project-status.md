# 项目进度与发版状态

> **活文档**：每次功能合入、发版前后更新本节。发版流程见 [`.changeset/README.md`](../../.changeset/README.md)。

**最后更新**：2026-07-20

---

## 1. 一句话现状

| 维度 | 状态 |
|------|------|
| **SDK 核心** | `@ydesign/core` + `@ydesign/editor-store` + `@ydesign/react-editor` 可生产使用（0.x 预览） |
| **UI 技术栈** | ✅ 内置 shadcn + 语义 CSS 变量（2026-07-19 完成）；`ui-react` / `ui-tokens` / `antd` 已下线 |
| **多页** | ✅ MVP + 统一时间线历史（2026-07-22）；心智模型见 [multi-page-scenes.md · 逻辑关系总览](./multi-page-scenes.md) |
| **npm 最新** | 见下表；**本地已 bump 至 0.7.0 线，待 `pnpm release` 推送 npm** |

---

## 2. 已发布包版本（npm）

| 包 | npm 当前 | 本地待发 | 本批变更 |
|----|----------|----------|----------|
| `@ydesign/core` | 0.4.0 | **0.4.1** ✅ bump | 多页切页时裁剪状态复位 |
| `@ydesign/editor-store` | 0.2.0 | **0.2.1** ✅ bump | `_commitActivePage` 序列化前自动取消裁剪 |
| `@ydesign/react-editor` | 0.6.0 | **0.7.0** ✅ bump | 内置 shadcn UI、内置主题、移除 `ui-react`/`ui-tokens` |
| `create-ydesign` | 0.1.0 | **0.2.0** ✅ bump | 脚手架模板对齐 shadcn 新依赖 |
| `@ydesign/vue-editor` | — | — | 规划中，`private` |

> 汇总 changelog 由 `pnpm sync-changelog` 同步至 `apps/docs/src/pages/changelog.md`。

---

## 3. 已实现功能清单

### 3.1 引擎层 `@ydesign/core`

- Fabric.js v6 画布引擎、Handler 体系（objects / history / zoom / crop / filters / scene…）
- **多页**：`SceneHandler.switchScene` / `exportToJSON` / `toThumbnail` / `createBlankScene`
- 图片裁剪：`ImageCropHandler`（含切页/清空画布时 `reset()`）

### 3.2 状态层 `@ydesign/editor-store`

- MobX-State-Tree `Store`：画布镜像、选区、字体、单位、侧栏状态
- **多页**：`pages[]` / `activePageId`、`setActivePage` / `addPage` / `clonePage` / `deletePage`
- 文档模型：`DesignDocument` ↔ `loadJSON` / `toDocumentJSON` / `toDraftJSON`
- 缩略图：`refreshPageThumbnail`、`hydrateMissingThumbnails`

### 3.3 UI 层 `@ydesign/react-editor`

- **Workspace + Toolbar + SidePanel + Pages** 编辑器骨架
- **内置 shadcn 组件**（`src/components/ui/`）：Button、Dialog、Popover、Dropdown、Select、Slider、Switch、Tabs、ColorPicker、Tooltip、Sonner 等
- **内置主题**：`theme/themes.ts`（11 预设 × light/dark）、`ThemeSwitcher`、`@ydesign/react-editor/theme`
- 样式：`import '@ydesign/react-editor/style.css'`（语义 CSS 变量 + Tailwind v4 扫描包内源码）
- **0.5.0 边界**：Topbar / Project / 业务 API 已移出 SDK，示例在 `apps/demo`

### 3.4 业务示例 `apps/demo`

- 完整 Topbar、本地草稿、多页、主题切换
- 无 `antd` / `ui-react` 依赖

### 3.5 脚手架 `create-ydesign`

- 多模板（full / minimal / photo × js/ts）
- 模板已对齐 `@ydesign/react-editor@0.7.x` 依赖方式

---

## 4. 路线图进度

```mermaid
flowchart LR
  subgraph done [已完成]
    A[0.5 业务下沉]
    B[0.6 多页 MVP]
    C[0.7 shadcn 内置 UI]
    D[裁剪切页修复]
  end
  subgraph now [进行中]
    E[文档收敛与 changelog 同步]
    F[0.7 发版]
  end
  subgraph next [规划]
    G[多页 M4/M5]
    H[createStore 完全入 editor-store]
    I[core/node 无头导出]
    J[vue-editor]
    K[Fumadocs 文档站]
  end
  done --> now --> next
```

| 阶段 | 内容 | 状态 |
|------|------|------|
| SDK 业务边界 | Topbar/Project 下沉 | ✅ 0.5.0 |
| 多页 M0–M3 | 加载/导出/CRUD/缩略图/切页 | ✅ · [multi-page-scenes.md](./multi-page-scenes.md) |
| 多页历史 | 统一时间线 + 按页画布栈缓存 | ✅ 2026-07-22 · 文首「逻辑关系总览」 |
| UI → shadcn 内置 | 移除 antd / ui-react / ui-tokens | ✅ 代码 2026-07-19 · npm **0.7.0 待发** |
| 多页 + 裁剪 | 切页时裁剪状态泄漏 | ✅ 代码 2026-07-20 · npm **patch 待发** |
| 文档站 | Docusaurus → Fumadocs | ⬜ 规划 |
| `@ydesign/core/node` | 无头 PNG/PDF | ⬜ 规划 |
| `vue-editor` | Vue 3 UI 层 | ⬜ 规划 |
| 多页 M4/M5 | 跨页剪贴板、PDF/ZIP | ⬜ 规划 |

---

## 5. 规范发版流程（Changesets）

本 monorepo 使用 [Changesets](https://github.com/changesets/changesets)。**不要手改 `package.json#version`**（发版 bump 除外）。

### 日常开发

```bash
# 1. 完成功能 / 修 bug 后写一份待发布单
pnpm changeset

# 2. commit 代码 + .changeset/*.md
```

### 准备发布

```bash
# 3. 消费所有 changeset，自动 bump 版本 + 写 CHANGELOG + 同步 docs
pnpm run version

# 4. 审阅 git diff，commit「chore: version packages」
```

### 发布到 npm

```bash
# 5. 构建并 publish（需 npm 登录与 publish 权限）
pnpm release
```

### 发版后

```bash
# 6. 推送代码 + 本次 release 产生的 annotated tag
#    --follow-tags：只推与当前分支可达的 annotated tag（比 --tags 更安全）
git push --follow-tags
```

> `pnpm release`（内部 `changeset publish`）会为每个发布的包自动打 annotated tag（如 `@ydesign/react-editor@0.7.0`），**无需**再手动 `git tag`。完整流程见根目录 [RELEASING.md](../../RELEASING.md)。

```bash
# 7. 在 npm 上将已废弃包标记 deprecated（一次性）
# @ydesign/ui-react、@ydesign/ui-tokens → 引导用户升级 @ydesign/react-editor@0.7.0
```

### 本批 changeset（已消费）

Changeset 文件 `.changeset/shadcn-builtin-and-crop-fix.md` 已由 `pnpm run version` 消费；当前工作区版本见上表。

---

## 6. 集成方升级指南（0.6.x → 0.7.0）

1. 升级依赖：

```bash
pnpm add @ydesign/react-editor@0.7.0 @ydesign/editor-store@0.2.1 @ydesign/core@0.4.1
```

2. **移除**（若曾安装）：

```bash
pnpm remove @ydesign/ui-react @ydesign/ui-tokens antd
```

3. 保留：

```ts
import '@ydesign/react-editor/style.css';
```

4. 主题（可选）：

```tsx
import { ThemeSwitcher } from '@ydesign/react-editor/theme';
```

5. 多页：继续使用 `<Pages store={store} />` 与 `store.setActivePage`（行为不变；裁剪切页 bug 已修）。

---

## 7. 相关文档

| 文档 | 说明 |
|------|------|
| [product-boundaries.md](./product-boundaries.md) | 产品分层与 SDK 边界 |
| [v0.2-architecture.md](./v0.2-architecture.md) | 历史 RFC + Phase 进度 |
| [multi-page-scenes.md](./multi-page-scenes.md) | 多页必读：文首逻辑关系总览 + 实现细节 |
| [mobx-state-architecture.md](./mobx-state-architecture.md) | Store / Handler 心智 |
| [RELEASING.md](../../RELEASING.md) | Monorepo 完整发版手册（含 `--follow-tags`） |
| [`.changeset/README.md`](../../.changeset/README.md) | Changesets 操作说明 |
