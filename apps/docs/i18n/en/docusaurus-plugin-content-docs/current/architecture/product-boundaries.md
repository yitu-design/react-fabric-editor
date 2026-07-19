---
id: product-boundaries
title: Product Boundaries
sidebar_position: 2
---

# Product Boundaries: What the SDK Owns vs. What You Build

Ydesign is a **canvas editor SDK**, not a finished SaaS product with an official template library or stock asset catalog.

Think of it in three layers:

```
Your business app (templates, CDN, AI, auth, billing)
        ↓  custom Sections + store API
@ydesign/react-editor (editor UI shell — trimmable)
        ↓
@ydesign/core + editor-store (canvas capabilities & state — zero business APIs)
```

---

## What the SDK should focus on

| Capability | Package | Examples |
|------------|---------|----------|
| Canvas rendering & interaction | `@ydesign/core` | Selection, snapping, rulers, history, crop, filters, inpaint Handler |
| Editor state | `@ydesign/editor-store` | `addElement`, `set`, `loadJSON`, `toJSON` |
| Composable UI shell | `@ydesign/react-editor` | Workspace, Toolbar, SidePanel, Section extension mechanism |
| Built-in UI infrastructure | `@ydesign/react-editor` | shadcn components, Button, Input, Modal, ColorPicker, and semantic CSS variables |

**Goal**: Whether you build a poster tool, T-shirt customizer, ID-photo app, or enterprise template system, you adapt through the same **canvas APIs** — not through SDK-owned business panels.

---

## What integrators should build themselves

The following are strongly recommended as **your own** implementations, not reliance on SDK default panels:

| Scenario | Why |
|----------|-----|
| **Template gallery** | Template data lives in your CMS / database; list UI is part of your brand |
| **Stock / asset library** | Unsplash, enterprise DAM, e-commerce SKU images all differ |
| **Upload & storage** | You must wire your OSS / S3 / COS; default base64 is demo-only |
| **ID photo / vertical workflows** | Heavy business logic — poor fit as generic SDK defaults |
| **Auto-save / project list** | See `project.ts` as reference; fork to your backend protocol |

Typical approach: write a custom `Section`, fetch your API inside `Panel`, then call `store.loadJSON()` or `store.addElement()` to push content onto the canvas. See [Custom Sections](../side-panel/custom-section).

---

## Built-in SidePanel: core vs. reference implementations

`DEFAULT_SECTIONS` mixes two kinds of panels:

### Core panels (canvas-focused — keep these)

| Section | Description |
|---------|-------------|
| `layers` | Layer order, visibility, lock |
| `size` | Canvas dimensions |
| `background` | Canvas background |
| `shapes` | Basic shape injection |
| `text` | Text injection & styling (font sources replaceable) |

### Reference implementations (demo / integration samples — replace in production)

| Section | Description |
|---------|-------------|
| `templates` | Sample: fetch template list → `store.loadJSON()`. **Build your own Section for your template library.** |
| `photos` | Sample asset grid. **Wire your own image library.** |
| `upload` | Sample local → base64. **Use OSS and your own upload panel.** |
| `idphoto` | ID-photo vertical demo, `visibleInList: false` |
| `inpaint` | Inpaint workflow UI; canvas logic lives in `InpaintHandler`; panel is replaceable |

:::tip Releases & dependencies
shadcn components and semantic CSS variables are built into `react-editor`. Changes to this UI infrastructure ship with `react-editor`; no separate UI package needs to be installed or published.

If you only change reference panels like `templates-panel`, you likewise **do not** need a `react-editor` release for SDK contract reasons; put business code in your own Section.
:::

---

## Recommended integration pattern

### 1. Trim defaults, insert business Sections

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

### 2. Canvas operations go through Store

```ts
// Load a design
await store.loadJSON(templateJson);

// Insert an asset
store.addElement({ type: 'image', src: url, left: 0, top: 0, width: 800, height: 600 });

// Update selection
store.set({ fill: '#171717' }, store.selectedElements[0]);
```

### 3. Reuse UI building blocks, not business data sources

- [`<ImagesGrid />`](../side-panel/utils-api): grid + lazy layout — **you supply data**
- [`SectionTab`](../side-panel/custom-section#about-sectiontab): matches built-in tab styling
- Built-in `@ydesign/react-editor` shadcn components: generic form and feedback capabilities styled with semantic CSS variables

---

## Roadmap (public commitment)

| Phase | Content |
|-------|---------|
| **Done (2026-07-19)** | `react-editor`, the demo, and `create-ydesign` migrated to built-in shadcn components and semantic CSS variables; the legacy UI packages were retired |
| **Now** | Document boundaries; keep reference Sections in-package for demos |
| **Near term** | Shrink default `DEFAULT_SECTIONS` to core panels; move template/asset samples to `examples/` |
| **Later** | `create-ydesign` scaffolds "core Sections + empty template Section placeholder" by default |

Ideas? Join [GitHub Discussions](https://github.com/yitu-design/react-fabric-editor/discussions).

---

## Next steps

- 👉 [Side Panel overview](../side-panel/overview)
- 👉 [Custom Sections](../side-panel/custom-section)
- 👉 [Built-in sections](../side-panel/builtin-sections)
- 👉 [Customizations](../customizations)
