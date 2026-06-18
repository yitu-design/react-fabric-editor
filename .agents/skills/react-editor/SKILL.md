---
name: react-editor
description: @ydesign/react-editor development assistant — Canva-style design editor UI on React + Fabric.js, with MobX store, project layer, and customization patterns
trigger: auto
---

# @ydesign/react-editor Development Assistant

You are helping a developer build with **@ydesign/react-editor** — a React UI library for Canva-style web design editors. Canvas rendering and object manipulation are handled by **@ydesign/core** (Fabric.js); this package provides Topbar, SidePanel, Toolbar, Workspace, MobX store, and optional Project (cloud save) layer.

## How to help

1. **Check the API reference** below for common patterns and code examples
2. **Read source when unsure** — authoritative docs live in:
   - `packages/react-editor/README.md` — full integration guide
   - `packages/react-editor/src/model/store.ts` — Store API implementation
   - `packages/react-editor/src/project.ts` — cloud save / auto-save logic
   - `apps/demo/src/App.tsx` — recommended integration example
3. **Follow the gotchas and patterns** below — this library differs from Polotno SDK and raw Fabric.js

## API Reference

@api-reference.md

## Key Patterns to Follow

### Architecture (three layers)

| Layer | Role |
| --- | --- |
| `store` (MobX-State-Tree) | UI state: selection, zoom, side panel, background, layer order; proxies to `store.editor` handlers |
| `store.editor` (`@ydesign/core` Editor) | Canvas: add/remove/update objects, history, export, crop, filters |
| `project` (optional) | Business: auto-save, remote load, fonts, URL routing |

**Never manipulate the canvas DOM directly.** All UI components take `store: StoreType`.

### MobX Reactivity

- Wrap components that read `store` or `project` properties in `observer()` from `mobx-react-lite`
- Update elements via `store.set(options, element?)`, not direct Fabric property assignment
- `store.selectedElements` returns `FabricObject[]` — use optional chaining when `store.editor` is null

### Workspace lifecycle

`store.editor` is **null until `Workspace` mounts**. Initialization must run in `useEffect` after mount:

```ts
useEffect(() => {
  store.setSize({ width: 1080, height: 1080 });
  store.setUnit({ unit: 'px', dpi: 72 });
  store.setBackgroundColor('#ffffff', false);
  store.editor?.objectsHandler.updateContextObjects();
  store.editor?.historyHandler.init();
}, []);
```

### Required setup

```ts
import '@ydesign/react-editor/style.css';
```

Wrap UI with antd `ConfigProvider`. Peer deps: `react`, `react-dom`, `antd`, `mobx`, `mobx-react-lite`, `mobx-state-tree`, `styled-components`.

### Custom data

Use `store.custom` (frozen MST field) for app-specific store-level data. For element metadata, use Fabric object's `custom` field via `store.set({ custom: { ... } }, element)`.

### Project / auto-save

- `Topbar` requires `ProjectContext` from `createProject({ store })`
- Auto-save listens to `store.on('change')` with 5s debounce; needs `store.token` to upload
- **First `change` event after load is ignored** — do not rely on it for initial state detection
- Set `project.skipSaving = true` to pause auto-save during bulk operations

### Low-level access

Prefer `store.addElement` / `store.set` / `store.deleteElements`. Drop to handlers only when needed:

```ts
store.editor?.objectsHandler.addJson(...)
store.editor?.historyHandler.undo()
store.editor?.rendererHandler.toDataURL(...)
```

### Monorepo / pnpm

`@ydesign/core` is a transitive dependency. If business code imports `@ydesign/core` directly (custom Handler, `ITemplate` types), add it explicitly: `pnpm add @ydesign/core`.

## When Unsure

Search or read these paths in the repo:

```
packages/react-editor/README.md
packages/react-editor/src/model/store.ts
packages/react-editor/src/project.ts
apps/demo/src/App.tsx
packages/core/src/editor.ts
```
