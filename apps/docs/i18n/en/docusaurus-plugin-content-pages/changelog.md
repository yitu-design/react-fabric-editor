---
title: Changelog
description: Release history of Ydesign packages
---

# Changelog

Ydesign is composed of several independently published packages, each with its own release cadence. This page aggregates their version history.

> 📦 Versions follow [SemVer](https://semver.org/). Starting from **v1.0**, every breaking change to public APIs is reflected in the major version number.

| Package | On npm | Current | Status |
| --- | --- | --- | --- |
| `@ydesign/core` | `@ydesign/core` | **0.2.0** | Public preview |
| `@ydesign/react-editor` | `@ydesign/react-editor` | **0.2.8** | Public preview |
| `@ydesign/vue-editor` | —— | —— | Planned |

All packages are still in the **0.x range**; some APIs may evolve based on feedback. **v1.0 will ship alongside the [Ydesign SDK v1.0 announcement blog](/blog/ydesign-sdk-v1).**

---

## `@ydesign/core`

Canvas rendering core — wraps Fabric.js v6, UI-framework agnostic.

### 0.2.0 _(current)_

- `InpaintHandler`: new **eraser** mode — wipe parts of an already painted mask straight on the canvas
- `InpaintHandler`: built-in **undo / redo** stack, one snapshot per stroke (pointerdown → pointerup)
- `InpaintHandler`: new `inpaint:status` event so external UI can subscribe and drive undo/redo button states
- `InpaintHandler`: new `replaceTargetImageSrc(url)` — drop in the AI result, auto-clear the mask and reset the history stack
- Fix: `InpaintHandler` lasso mode no longer fills a blue overlay while dragging. The dashed path is now drawn in real time and only closes + fills the mask on `mouseup` — matching the lasso UX in Photoshop / Figma.

### 0.1.9

- `InpaintHandler`: AI eraser now supports **brush / rect / lasso** modes, exports a black-and-white mask + base image for backend AI processing
- `ImageStrokeHandler`: image outline supports dashed strokes and inner/outer variants
- `HotkeyHandler`: key bindings auto-adapt `Ctrl` / `Command`
- Performance: batched redraws during canvas resize, much smoother

### 0.1.x milestones

- Handlers introduced: `WorkareaHandler` / `ZoomHandler` / `ObjectsHandler` / `EventHandler` / `HotkeyHandler` / `LockHandler` / `LayerHandler` / `AlignmentHandler` / `RendererHandler` / `HistoryHandler` / `SceneHandler` / `ImageFiltersHandler` / `ImageCropHandler` / `GuidelinesHandler` / `ResizeHandler` / `ImageStrokeHandler` / `InpaintHandler`
- `Editor` unifies internal communication via `EventManager`
- `CustomCanvas` wraps Fabric `Canvas` lifecycle (init / dispose / resize)
- Utility exports: `parser`, `nanoid`

---

## `@ydesign/react-editor`

Official React UI layer, built on React 18 + Ant Design v6 + MobX + mobx-state-tree. The npm package is currently `@ydesign/react-editor` and will be renamed to `@ydesign/react-editor` on v1.0.

### 0.2.8 _(current)_

- New: Inpaint side panel adds an **eraser** mode to wipe out already-painted mask regions
- New: **Undo / redo** buttons in the Inpaint panel, auto-disabled based on stack state
- Polish: lasso mode now shows only a dashed trail while dragging and closes + fills on mouse-up — matches Photoshop / Figma
- Polish: project auto-save is paused on entering Inpaint mode (so the temporary mask never gets persisted) and resumed on exit
- Integrates `@ydesign/core@0.2.0` Inpaint extensions (eraser + undo/redo events)
- Fix: `objects` snapshot was not synced after manual image reposition
- Polish: mobile side panel layout and open/close logic

### 0.2.7

- Pushing to history stack when loading a template from JSON, so "undo after load" works

### 0.2.6

- Internal stability fixes and minor polish

### 0.2.5

- `createStore` now accepts a `debug` option that prints detailed event logs

### 0.2.4

- Fix: `store.objects` update fired twice in certain scenarios

### 0.2.3

- Shadow effect application fixes

### 0.2.2

- Canvas background can be updated dynamically (`store.backgroundColor` accepts solid or gradient)

### 0.2.1

- "Frame" elements are now selectable

### 0.2.0

- **Rename**: `design` → `scene` (internal model)
- `SceneHandler` provides a unified entry for template import / export

---

### 0.1.x milestones

- **Side panels**: templates, text, photos, shapes, upload, background, layers, size, ID photo, AI eraser — 10 built-in panels
- **Toolbar**: switches dynamically based on selection type (`textbox` / `image` / `path` / multi-select / crop mode, etc.)
- **Top bar**: create file, canvas size controls, theme switch
- **`<Workspace />`**: hosts the Fabric canvas with zoom, hotkeys, and context menu
- **MST Store**: unified state (`width` / `height` / `scale` / `selectedElementsIds` / `fonts` / `editor`, etc.)
- **i18n**: `setTranslations` / `getTranslations` / `translate` / `t`
- **Backend wiring**: `setBaseURL` / `setAPI` to override built-in endpoints
- **Custom upload**: `setUploadFunc`
- **Font management**: `addGlobalFont` / `removeGlobalFont` / `replaceGlobalFonts` / `setGoogleFontsVariants`

---

## `@ydesign/vue-editor`

Official Vue 3 UI layer, built on Vue 3 + Pinia.

### Unreleased (planned)

- API parity with `@ydesign/react-editor`
- Shares `@ydesign/core`; JSON schema fully interoperable between React and Vue
- Roadmap: see [Vue integration](/docs/integrations/vue)

---

## v1.0 release plan

v1.0 will ship the following packages together:

- `@ydesign/core@1.0.0`
- `@ydesign/react-editor@1.0.0` (renamed from `@ydesign/react-editor`)
- `@ydesign/vue-editor@1.0.0-beta.1`

Starting with v1.0:

- ✅ Public APIs are stabilized; breaking changes will bump the major version
- ✅ JSON schema of `@ydesign/core` and `@ydesign/react-editor` is locked; future versions stay backward-compatible
- ✅ Announcements and upgrade guides will be posted on the [blog](/blog)

---

> Feedback or ideas? Open an issue on [GitHub](https://github.com/liaojunhao/react-fabric-editor/issues) — we'd love to hear from you.
