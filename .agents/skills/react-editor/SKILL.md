---
name: react-editor
description: @ydesign/react-editor development assistant — Canva-style design editor UI on React + Fabric.js, with MobX store and Handler-based canvas engine
trigger: auto
---

# @ydesign/react-editor Development Assistant

You help developers build with **@ydesign/react-editor**. Canvas rendering is **@ydesign/core** (Fabric.js). This package provides SidePanel, Toolbar, Workspace, and MobX store. Business layers (Project / Topbar / APIs) live in **apps/demo**, not the SDK (0.5.0+).

## How to help

1. **Read the API reference** — especially §0–§2 decision tables (Store vs Handler)
2. **Authoritative sources**:
   - `.agents/skills/react-editor/api-reference.md` — this skill’s API map
   - `packages/react-editor/README.md` — integration guide
   - `docs/architecture/product-boundaries.md` — product layers + known debt
   - `packages/editor-store/src/store.ts` — Store implementation
   - `packages/core/src/editor.ts` — Handler mounting
   - `apps/demo/src/App.tsx` — full integration example
3. **Do not cargo-cult Polotno** — underlying engine is Fabric; prefer existing Handlers over new Store wrappers

## API Reference

@api-reference.md

## Key Patterns

### Store vs Handler (must follow)

| Need | Use |
| --- | --- |
| UI / session / fonts / side panel / units | `store.*` |
| Everyday CRUD, size, background, export, simple layers | Prefer `store.*` (thin wrappers) |
| History, real zoom, align, lock, crop, filters, inpaint, group… | `store.editor?.xxxHandler` |

**Store = observable app state + high-frequency convenience. Handler = canvas engine surface.**

### MobX

- Components reading `store` → wrap with `observer()` from `mobx-react-lite`
- Update elements via `store.set(options, element?)`, not raw Fabric assignment
- `store.editor` is null until `Workspace` mounts

### Workspace lifecycle

```ts
useEffect(() => {
  store.setSize({ width: 1080, height: 1080 });
  store.setUnit({ unit: 'px', dpi: 72 });
  store.setBackgroundColor('#ffffff', false);
  store.editor?.objectsHandler.updateContextObjects();
  store.editor?.historyHandler.init();
}, []);
```

### Setup

```ts
import '@ydesign/react-editor/style.css';
```

Peer deps: `react`, `react-dom`, `mobx`, `mobx-react-lite`, `mobx-state-tree`, `styled-components`. UI uses shadcn components built into `@ydesign/react-editor`, styled by semantic CSS variables from its bundled stylesheet; no separate UI package is required.

### Confusing dual APIs

- **Selection**: `store.selectElements(ids)` only updates MST ids; canvas selection needs `objectsHandler.select(...)`
- **Zoom**: `store.setScale` is UI number; real viewport uses `zoomHandler.*`
- **Stubs**: do not use `store.clear()` / `store.setElementZIndex` — use Handlers

### Multi-page / template placement（产品边界）

加载要分两层，不要混用：

| 场景 | 怎么做 |
| --- | --- |
| 打开 / 恢复工程 | `store.loadJSON(doc)`（默认 `replace`） |
| 合并另一份多页工程 | `store.loadJSON(doc, { mode: 'append' })` → **追加全部 pages** |
| 模板卡「用这一页」 | 先 `singleTemplateFromParsedInput` → `replacePage` / `importPage` |
| 模板卡「整工程顶替」 | `loadJSON(原文档)`，保留多页结构 |

**口令：`append` = 工程合并；模板「加一页」= 先抽单页再 `importPage`。**

数据与历史：

- 上游（PSD 等）可以是单页 JSON；**落盘永远是多页 `DesignDocument`**
- 切页**进行中**不保存；**结束后**要落盘（含 `activePageId`）
- **统一撤销**：`store.undo()` / `store.redo()`（**时间线倒序**；页内栈按 `pageId` 缓存，删页恢复后仍可撤改字）
- 页增删复制 / importPage / replacePage → `document` 快照；页内编辑 → `canvas` + `pageId` + `HistoryHandler`
- 不要直接调 `historyHandler.undo()`（会漏掉页级撤销，也绕过时间线）

详情见 `api-reference.md` §4.5 与 `docs/architecture/multi-page-scenes.md`（文首 **逻辑关系总览** + §4.0 / §9）。

### Business layer

Project / Topbar / cloud APIs → copy from `apps/demo`. Do not import `@ydesign/react-editor/project` or `/topbar` (removed in 0.5.0).

### Low-level

```ts
store.editor?.objectsHandler.addJson(...)
store.editor?.historyHandler.undo()
store.editor?.rendererHandler.toDataURL(...)
```

### Monorepo / pnpm

Direct `@ydesign/core` imports need `pnpm add @ydesign/core`.

## When Unsure

```
packages/editor-store/src/store.ts
packages/core/src/editor.ts
packages/react-editor/README.md
apps/demo/src/App.tsx
docs/architecture/multi-page-scenes.md   # 多页必读：文首「逻辑关系总览」
docs/architecture/mobx-state-architecture.md
```
