---
id: scenes
title: Scenes & Import/Export
sidebar_position: 3
---

# Scenes & Import/Export

A **Scene** is Ydesign's abstraction for "a complete design". A scene contains:

- Workarea info (size, background, bleed)
- All canvas elements (text, images, shapes, groups)
- The list of fonts in use

Every import, export, and design-switch flows through a scene, implemented by [`SceneHandler`](https://github.com/liaojunhao/react-fabric-editor/blob/master/packages/core/src/handlers/SceneHandler.ts) in `@ydesign/core`.

> 💡 **A note about "pages"**: SDKs like Polotno split a design into multiple `Page` objects, each being an independent canvas. **Ydesign currently supports one page per store** — one canvas, one design. **Multi-page support** is planned as an extension of `SceneHandler`, see [Multi-page (planned)](#multi-page-planned) at the end of this page.

---

## Import / export

### Export the current design (JSON)

```ts
const json = store.toJSON();
/* => {
  version: '6.x',
  objects: [ ... ],       // all canvas objects
  background: '#ffffff',
  // ... other fabric metadata
}
*/
```

The JSON can be:

- Stored in your database or object storage
- Combined with `toDataURL` to generate a thumbnail
- Restored later with `loadJSON`

### Restore from JSON

```ts
await store.loadJSON(json);
```

Internally, `loadJSON`:

1. Clears the canvas
2. Calls `sceneHandler.importFromJSON(json)` to reload objects
3. Restores workarea size / background / fonts
4. Fits to screen (`workareaHandler.auto()`)
5. Resets the history stack (`historyHandler.init()`)
6. Restores any custom image strokes

This is a full hot-swap — no need to recreate the store or remount the editor.

### Export as image (PNG / JPEG / WebP)

```ts
// base64
const dataUrl = await store.toDataURL({
  multiplier: 2,       // scale factor for high-DPI output
  format: 'png',
  quality: 0.9,
});

// Blob (easy to upload / download)
const blob = await store.toBlob({ multiplier: 2, format: 'jpeg' });

// Download directly
await store.saveAsImage({
  multiplier: 2,
  format: 'png',
  fileName: 'my-design.png',
});
```

### Full `ExportOptions`

```ts
interface ExportOptions {
  multiplier: number;                       // scale factor (required)
  format?: 'jpeg' | 'png' | 'webp';
  quality?: number;                         // 0-1, for jpeg / webp
  enableRetinaScaling?: boolean;            // add device pixel ratio
  left?: number;                            // crop start x
  top?: number;                             // crop start y
  width?: number;                           // crop width
  height?: number;                          // crop height
  filter?: (object: any) => boolean;        // skip objects returning false
}
```

Handy patterns:

```ts
// Export without watermark elements
await store.toBlob({
  multiplier: 2,
  filter: obj => obj.name !== 'watermark',
});

// Export only the 1000×1000 region centered on the canvas
await store.toDataURL({
  multiplier: 1,
  left: (store.width - 1000) / 2,
  top: (store.height - 1000) / 2,
  width: 1000,
  height: 1000,
});
```

---

## Template center / backend integration

A typical production flow:

```ts
import { reaction } from 'mobx';

// 1) Open a template
async function openTemplate(templateId: string) {
  const res = await fetch(`/api/templates/${templateId}`);
  const { json } = await res.json();
  await store.loadJSON(json);
}

// 2) Auto-save (1s debounce)
reaction(
  () => store.toJSON(),
  json => {
    fetch('/api/designs/current', {
      method: 'PUT',
      body: JSON.stringify(json),
    });
  },
  { delay: 1000 },
);

// 3) On publish, submit JSON + preview PNG
async function publish() {
  const [json, dataUrl] = await Promise.all([
    store.toJSON(),
    store.toDataURL({ multiplier: 2, format: 'png' }),
  ]);
  await fetch('/api/publish', {
    method: 'POST',
    body: JSON.stringify({ json, preview: dataUrl }),
  });
}
```

The built-in Templates panel uses this same mechanism. Point it at your own backend with [`setAPI('templateList', ...)`](../config#switch-the-backend-host--replace-an-endpoint).

---

## Scenes & fonts

During `loadJSON`, Ydesign handles fonts automatically:

```ts
await store.loadJSON(json);
// Internally:
// 1. Scans json.objects for every fontFamily
// 2. Matches against the global font registry (via addGlobalFont)
// 3. Adds matched fonts into store.fonts, triggering on-demand load
```

That means:

- **User fonts** (`store.fonts`) are serialized with the JSON — different users opening the same design get the same rendering
- **Global fonts** (`addGlobalFont`) stay out of JSON but are matched at runtime

See [Editor Configuration · Fonts](../config#how-to-manage-fonts).

---

## `SceneHandler` core API

For lower-level control, go directly to `@ydesign/core`'s `SceneHandler`:

```ts
import type { ITemplate } from '@ydesign/core';

const scene: ITemplate = {
  version: '6.0.0',
  objects: [ /* ... */ ],
  background: '#fff',
};

// Import (normalizes origin, stringifies ids, locks workarea, …)
const workarea = await store.editor!.sceneHandler.importFromJSON(scene);
```

`SceneHandler.importFromJSON` does far more than Fabric's native `canvas.loadFromJSON`:

| Step | Purpose |
| --- | --- |
| Clear the canvas | Avoid leftover objects |
| Record objects with `originX/Y === 'center'` | `loadFromJSON` positions by `left/top`; we reapply center after |
| `formatObjects` pre-processing | Normalize origin, stringify ids, add `crossOrigin` to images, lock workarea |
| Call `canvas.loadFromJSON` | Fabric native load |
| Reapply centered positions | `setPositionByOrigin('center', 'center')` |
| Restore canvas dimensions | `loadFromJSON` overwrites width/height; we restore it |
| Re-fetch `workarea` reference | All objects are re-created; old refs are stale |
| `auto()` + `historyHandler.init()` | Fit to screen, reset history stack |
| `restoreStrokesFromCanvas` | Restore custom image strokes |

That glue is all centralized in `SceneHandler`. In practice, `store.loadJSON()` is enough for almost every case.

---

## Multi-page (planned)

At the moment, **one `store` owns one canvas**. For business cards, social covers, or single-page posters that's perfect.

For **multi-page PDFs, slide decks, booklets**, we need page switching. Full architecture & milestones:

👉 **[multi-page-scenes.md](https://github.com/yitu-design/react-fabric-editor/blob/master/docs/architecture/multi-page-scenes.md)** (internal RFC)

### Design principle

**Multi-page = orchestration of multiple Scene JSONs, not multiple Fabric canvases.**  
Switching pages: serialize the current canvas → hot-reload the target JSON. UI: bottom Pages strip (`@ydesign/react-editor/pages`, currently a stub).

| Layer | Package | Responsibility |
|-------|---------|----------------|
| Engine | `@ydesign/core` · `SceneHandler` | `exportToJSON` / switch transaction / thumbnails / events |
| State | Store (`editor-store`) | `scenes` / `activeSceneId` / CRUD / reorder |
| UI | `react-editor/pages` | Bottom Pages timeline |

### Expected API (draft)

```ts
store.scenes; // => Array<{ id: string; thumbnail: string; json: ITemplate }>
store.addScene({ width: 1080, height: 1080 });
await store.setActiveScene(sceneId);
store.deleteScene(sceneId);
store.cloneScene();
store.moveScene(fromIndex, toIndex);
```

Each `setActiveScene` call will:

1. Call `sceneHandler.exportToJSON()` on the **current** page into `scenes[oldIndex]`
2. Call `sceneHandler.importFromJSON(scenes[newIndex].json)` on the **target** page
3. Emit `scene:changed` so the UI updates

### Expected JSON (draft)

```json
{
  "version": "1.0",
  "kind": "ydesign-document",
  "activeSceneId": "scene-1",
  "scenes": [
    { "id": "scene-1", "name": "Cover", "width": 1080, "height": 1080, "data": { "objects": [...] } },
    { "id": "scene-2", "name": "Page-1", "width": 1080, "height": 1080, "data": { "objects": [...] } }
  ],
  "fonts": []
}
```

Single-page and multi-page JSONs stay **compatible**: bare Fabric/workarea JSON → one scene; multi-page envelope loads `activeSceneId`.

### Why not just reuse Fabric's JSON?

Fabric's `canvas.toJSON()` knows one canvas. Multi-page needs scene metadata, resource reuse policy, and clear boundaries for selection / history — that belongs on `SceneHandler` + Store.

### Roadmap

- [x] **M0** — Architecture RFC + docs / `Pages` stub
- [ ] **M1** — `SceneHandler.exportToJSON` + switch transaction + events
- [ ] **M2** — `store.scenes` / `setActiveScene`; multi-page envelope I/O
- [ ] **M3** — Bottom `<Pages />` timeline (wire into demo)
- [ ] **M4** — Cross-page clipboard
- [ ] **M5** — Multi-page PDF / per-page export (optional `@ydesign/core/node`)

If you have a concrete multi-page use case, open a [GitHub Discussion](https://github.com/yitu-design/react-fabric-editor/discussions) or ask about the beta.

---

## Next

- 👉 [Store overview](./store)
- 👉 [Elements](./elements)
- 👉 [Editor Configuration · Fonts](../config#how-to-manage-fonts)
