# @ydesign/react-editor — AI Coding Rules

You are working with **@ydesign/react-editor**, a React UI library for Canva-style design editors. Canvas logic lives in **@ydesign/core** (Fabric.js). State uses MobX/MobX-State-Tree; UI uses antd + styled-components + Tailwind (in `style.css`).

Package: `@ydesign/react-editor` · License key: https://ydesign.com/cabinet/

---

## Quick Start

### One-line mount (demo / embed)

```ts
import { createDesignEditorApp } from '@ydesign/react-editor';
import '@ydesign/react-editor/style.css';

const { store, root } = createDesignEditorApp({
  container: document.getElementById('root')!,
  key: 'YOUR_LICENSE_KEY',
  sections: ['text', 'photos', 'shapes', 'upload', 'background', 'layers'],
});

// createDemoApp is an alias
```

### Component composition (recommended)

```tsx
import {
  DesignEditorContainer,
  SidePanelWrap,
  WorkspaceWrap,
} from '@ydesign/react-editor';
import { Topbar } from '@ydesign/react-editor/topbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import createStore from '@ydesign/react-editor/model/store';
import { createProject, ProjectContext } from '@ydesign/react-editor/project';
import '@ydesign/react-editor/style.css';

const store = createStore({ key: 'YOUR_LICENSE_KEY', token: 'JWT', workspaceId: 'WS' });
const project = createProject({ store });

<ProjectContext.Provider value={project}>
  <ConfigProvider theme={{ /* antd */ }}>
    <Topbar store={store} />
    <DesignEditorContainer>
      <SidePanelWrap>
        <SidePanel store={store} defaultSection="templates" />
      </SidePanelWrap>
      <WorkspaceWrap>
        <Toolbar store={store} />
        <Workspace store={store} />
        <ZoomButtons store={store} />
        <RulerButton store={store} />
      </WorkspaceWrap>
    </DesignEditorContainer>
  </ConfigProvider>
</ProjectContext.Provider>
```

---

## Layout Components

| Component | Purpose |
| --- | --- |
| `DesignEditorContainer` | Root flex container (horizontal desktop / vertical mobile) |
| `SidePanelWrap` | Side panel wrapper (width / mobile bottom tabs) |
| `WorkspaceWrap` | Workspace wrapper (toolbar + canvas + floating controls) |

Recommended viewport layout:

```tsx
<div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
  <Topbar store={store} />
  <div style={{ flex: 1, height: 'calc(100% - 55px)' }}>
    <DesignEditorContainer>...</DesignEditorContainer>
  </div>
</div>
```

---

## createStore

**One store per application.**

```ts
import createStore from '@ydesign/react-editor/model/store';

const store = createStore({
  key: 'YOUR_LICENSE_KEY',       // required
  token: 'YOUR_JWT_TOKEN',       // optional, for cloud API
  workspaceId: 'YOUR_WORKSPACE', // optional
});
```

`Workspace` mounts → creates `@ydesign/core` Editor → assigns to `store.editor` via `_setEditor`.

---

## Store API — Selection

```ts
store.selectElements(['element-id-1']);  // set selection by ids
store.selectedElements;                // FabricObject[]
store.selectedShapes;                  // selected, groups flattened (non-group children)
store.selectedElementsIds;
store.getElementById('id');
store.find((el) => el.type === 'textbox');
```

---

## Store API — Canvas & Workarea

```ts
store.setSize({ width: 1080, height: 1080 });
store.setUnit({ unit: 'px', dpi: 72 });  // unit: px | mm | cm | in
store.setBackgroundColor('#ffffff', false);  // second arg: record history?
store.setScale(1.5);

store.width;   // synced from editor on workarea:changed
store.height;
store.scale;
store.scaleToFit;
store.rulesVisible;  // ruler visibility
```

---

## Store API — Elements

```ts
// Add element (Fabric JSON shape)
await store.addElement({
  type: 'textbox',
  text: '双击编辑文字',
  fontFamily: 'Roboto',
  fontSize: 44,
  left: 100,
  top: 100,
  width: 400,
}, /* isHistory? */, /* autoSelect? default true */);

await store.addElement({
  type: 'image',
  src: 'https://example.com/photo.jpg',
  left: 0,
  top: 0,
  width: 800,
  height: 600,
});

// Update properties
store.set({ fontSize: 48 }, element);
store.set({ fill: 'red' });  // selected element if element omitted

store.deleteElements(['id1', 'id2']);
store.clone();  // duplicate selected
```

Common element `type` values: `textbox`, `image`, `path`, `rect`, `circle`, `ellipse`, `triangle`, `group`.

---

## Store API — Layers

```ts
store.moveElementsUp(ids);
store.moveElementsDown(ids);
store.moveElementsTop(ids);
store.moveElementsBottom(ids);
store.canMoveElementsUp(ids);
store.canMoveElementsDown(ids);
```

---

## Store API — Import / Export

```ts
await store.loadJSON(templateData);  // ITemplate from @ydesign/core

const json = store.toJSON();
const obj = store.toObject();

const blob = await store.toBlob({
  multiplier: 2,
  format: 'png',       // jpeg | png | webp
  quality: 0.9,
});

await store.saveAsImage({
  multiplier: 1,
  format: 'jpeg',
  fileName: 'design',
});

const dataUrl = await store.toDataURL({ multiplier: 2 });
```

---

## Store API — UI State

```ts
store.openedSidePanel;
store.openSidePanel('text');   // pass '' to close
store.openSidePanel('inpaint'); // special modes — cannot close by tab click

store.on('change', (objects) => {
  // fires when store.objects snapshot changes (deep equal check)
});
```

---

## Store API — Fonts

```ts
store.addFont({
  fontFamily: 'MyFont',
  url: 'https://example.com/font.woff2',
  name: '我的字体',
});

await store.loadFont('MyFont');
store.removeFont('MyFont');
```

`loadJSON` auto-matches fonts from template against `globalFonts`.

---

## Store API — Editor Handlers (low-level)

Access via `store.editor` after Workspace mount:

| Handler | Typical use |
| --- | --- |
| `objectsHandler` | `addJson`, `update`, `remove`, `clone`, `findOneById` |
| `workareaHandler` | `setSize`, `setWorkareaBgColor` |
| `layerHandler` | `bringForward`, `sendBackwards`, `bringToFront`, `sendToBack` |
| `historyHandler` | `undo`, `redo`, `init` |
| `rendererHandler` | `toJSON`, `toBlob`, `toDataURL`, `toObject` |
| `sceneHandler` | `importFromJSON` |
| `imageCropHandler` | `cropCancel`, crop mode |
| `imageFiltersHandler` | image filters |
| `inpaintHandler` | AI inpaint mode |
| `rulerHandler` | ruler display |
| `zoomHandler` | canvas zoom |
| `alignmentHandler` | align / distribute |
| `lockHandler` | element locking |
| `hotkeyHandler` | keyboard shortcuts |

```ts
store.editor?.historyHandler.undo();
store.editor?.imageCropHandler.cropCancel();
```

---

## SidePanel

### Built-in sections

| name | Panel | In default tabs |
| --- | --- | --- |
| `templates` | Templates | ✅ |
| `text` | Text | ✅ |
| `photos` | Stock photos | ✅ |
| `shapes` | Shapes / lines | ✅ |
| `upload` | Local upload | ✅ |
| `background` | Background | ✅ |
| `layers` | Layers | ✅ |
| `size` | Canvas size | ✅ |
| `idphoto` | ID photo layout | ❌ (open programmatically) |
| `inpaint` | AI inpaint | ❌ (open programmatically) |

```tsx
import { SidePanel, DEFAULT_SECTIONS, SectionTab, type Section } from '@ydesign/react-editor/side-panel';

<SidePanel
  store={store}
  sections={['text', 'photos', 'shapes']}
  defaultSection="text"
/>

// Custom section
const MySection: Section = {
  name: 'my-panel',
  Tab: (props) => (
    <SectionTab name="自定义" {...props}><MyIcon /></SectionTab>
  ),
  Panel: ({ store }) => <MyPanel store={store} />,
};

<SidePanel store={store} sections={[MySection, 'text', 'shapes']} />
```

---

## Toolbar

Auto-switches by selected element type:

| type | Toolbar |
| --- | --- |
| `textbox` | `TextToolbar` |
| `image` | `ImageToolbar` |
| `path` / `rect` / `circle` / `ellipse` / `triangle` | `FigureToolbar` |
| multi same type | matching toolbar |
| multi mixed types | `ManyToolbar` |
| none selected | `DefaultToolbar` |
| cropping | `CropImageToolbar` |

```tsx
import { Toolbar, registerToolbarComponent } from '@ydesign/react-editor/toolbar';

<Toolbar
  store={store}
  components={{
    ActionControls: () => <MyDownloadButton store={store} />,
    textMyFeature: () => <MyTextFeature store={store} />,
  }}
/>

registerToolbarComponent('my-type', MyTypeToolbar);
```

Replaceable slots: `History`, `Position`, `Opacity`, `Lock`, `Duplicate`, `Remove`, `Group`, `ActionControls`.

---

## Project (cloud save)

```tsx
import { createProject, ProjectContext, useProject } from '@ydesign/react-editor/project';

const project = createProject({ store });

<ProjectContext.Provider value={project}>
  <Topbar store={store} logo="/logo.svg" />
</ProjectContext.Provider>
```

| API | Description |
| --- | --- |
| `project.firstLoad(data?)` | Load from URL params or JSON |
| `project.save()` | Manual save (thumbnail + upload) |
| `project.getGlobalFont(fonts?)` | Load team fonts |
| `project.status` | `loading` / `save` / `has-changes` / `saving` / `saved` |
| `project.name` | Design title |
| `project.skipSaving` | Pause auto-save |
| `project.setLanguage(lang)` | i18n |

### URL params (demo convention)

| Param | Meaning |
| --- | --- |
| `?id=xxx&type=me` | Load from personal assets |
| `?id=xxx&type=record` | Load from design record |
| `?createEmptyPoster=true` | Blank canvas |
| `?width=1000&height=1000&unit=px&dpi=72` | Blank canvas size |
| `?sections=text,photos` | Limit side panel sections |
| `?defaultSection=text` | Default open section |

---

## Config & Extension

```ts
import {
  setBaseURL,
  setAPI,
  URLS,
  setTranslations,
  PathShapeLibs,
  PathLineLibs,
} from '@ydesign/react-editor/config';

setBaseURL('https://your-api.com');
setTranslations(zhJson, { validate: true });

import { translate } from '@ydesign/react-editor/utils/l10n';
import { unitToPx, pxToUnitRounded } from '@ydesign/react-editor/utils/unit';
import { useLock } from '@ydesign/react-editor/hooks/use-lock';
```

---

## Subpath Imports

```ts
import { createDesignEditorApp } from '@ydesign/react-editor';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { SidePanel, DEFAULT_SECTIONS } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import createStore from '@ydesign/react-editor/model/store';
import { createProject } from '@ydesign/react-editor/project';
import '@ydesign/react-editor/style.css';
```

CDN: `@ydesign/react-editor/bundle` → `window.YDesignEditor`.

---

## Common Gotchas

1. **`store.editor` is null before Workspace mounts** — never call canvas APIs at module top-level.

2. **Initialize history after mount** — call `updateContextObjects()` then `historyHandler.init()` in `useEffect`.

3. **Do not manipulate canvas DOM** — use `store` / `store.editor` handlers.

4. **Import `style.css`** — required for layout and Tailwind dark-mode canvas background.

5. **Wrap with `ConfigProvider`** — antd components inside the editor need it.

6. **Use `store.set()` for element updates** — not Polotno's `element.set()`; this is Fabric.js under the hood.

7. **Auto-save skips first change** — `project` ignores the first `store.on('change')` after construction.

8. **Cloud save needs `token`** — without token, `project.save()` logs warning and sets status `saved` without upload.

9. **`inpaint` / `idphoto` panels** — opened via `store.openSidePanel()`; user cannot close by clicking tab; close from panel logic.

10. **pnpm strict mode** — direct `@ydesign/core` imports require explicit dependency in consumer `package.json`.

11. **MobX `observer()`** — required on components reading `store` or `project` observables.

12. **Font loading before export** — `loadJSON` handles fonts; for dynamic fonts call `store.loadFont()` before export if needed.

---

## Monorepo Layout

```
react-fabric-editor/
├── packages/
│   ├── core/           # @ydesign/core — Fabric Editor + Handlers
│   └── react-editor/   # @ydesign/react-editor — UI + store + project
├── apps/demo/          # Full integration example
└── packages/create-ydesign/  # Scaffold: npm create ydesign@latest
```

When editing this package, prefer changes in `packages/react-editor/src/` and run `pnpm build` in that package.
