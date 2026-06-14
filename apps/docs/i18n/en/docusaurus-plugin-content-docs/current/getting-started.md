---
id: getting-started
title: Getting Started
sidebar_position: 2
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Getting Started

Use the **`create-ydesign`** scaffolding tool to spin up a ready-to-run [`@ydesign/react-editor`](./overview#ydesignreact-editor) editor project with a single command. It ships a preconfigured Vite + React + TypeScript setup, so you skip wiring up dependencies, styles, and entry files — and you're running in seconds.

---

## Prerequisites

- **[Node.js](https://nodejs.org/en/) 20.19+ / 22.12+** (same as Vite 7's requirement)
- A package manager: npm / pnpm / yarn

---

## Scaffolding your first Ydesign project

Run the command below and follow the prompts:

<Tabs groupId="package-manager">
  <TabItem value="npm" label="npm" default>

```bash
npm create ydesign@latest
```

  </TabItem>
  <TabItem value="pnpm" label="pnpm">

```bash
pnpm create ydesign
```

  </TabItem>
  <TabItem value="yarn" label="Yarn">

```bash
yarn create ydesign
```

  </TabItem>
</Tabs>

The CLI then launches an interactive wizard that asks, in order:

1. **Project name** — defaults to `ydesign-project`, used as the directory name
2. **Overwrite?** (only when the target directory is non-empty) — choose "Remove existing files and continue / Ignore files and continue / Cancel"
3. **Package name** — asked only when the project name isn't a valid npm package name; auto-converted by default
4. **Select a template** — see [Available templates](#available-templates)

When the wizard finishes, the scaffold generates the project and prints the next commands:

```bash
✔ Project created! Next steps:

  cd ydesign-project
  npm install
  npm run dev
```

---

## Specifying the project name and template directly

If you already know the project name and template, you can **skip the prompts** with command-line arguments:

<Tabs groupId="package-manager">
  <TabItem value="npm" label="npm" default>

```bash
# note: npm needs an extra -- to forward args to the scaffold
npm create ydesign@latest my-editor -- --template react-editor
```

  </TabItem>
  <TabItem value="pnpm" label="pnpm">

```bash
pnpm create ydesign my-editor --template minimal
```

  </TabItem>
  <TabItem value="yarn" label="Yarn">

```bash
yarn create ydesign my-editor --template photo-editor
```

  </TabItem>
</Tabs>

> ⚠️ **About that `--` with `npm`:** `npm create` consumes its own arguments first; everything after `--` is passed through to `create-ydesign`. So with npm you must put `--` before `--template`, while **pnpm / yarn don't need it**.

Valid values for `--template` (short: `-t`) are: `react-editor`, `minimal`, `photo-editor`.

---

## Available templates

| Template | Description | Best for |
| --- | --- | --- |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>react-editor</code> | Full design editor: topbar + side panel + toolbar + canvas + i18n + theme switching | A feature-complete "Canva-style" editor |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>minimal</code> | Minimal runnable editor: toolbar + canvas + zoom buttons only | Starting from a bare skeleton and building UI yourself |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>photo-editor</code> | Photo editor mode: upload / photos / masks / filters | Image processing, ID photos, poster backgrounds, etc. |

Every template is a standard **Vite + React 18 + TypeScript** project that includes:

- `@ydesign/react-editor` and the required peer dependencies (antd, mobx, styled-components, etc.) preconfigured
- The editor stylesheet import: `import '@ydesign/react-editor/style.css'`
- A ready-to-run `src/App.tsx` example

---

## CLI options

| Option | Description |
| --- | --- |
| `-t, --template <name>` | Pick a template, skipping the interactive prompt |
| `--overwrite` | Clear the target directory and continue if it's non-empty |
| `-h, --help` | Show help |

---

## Running the project

Enter the generated directory, install dependencies, and start the dev server:

```bash
cd my-editor
npm install
npm run dev
```

Open the browser to see the editor. The generated project structure looks roughly like this (using `minimal` as an example):

```
my-editor/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx          # App entry
    ├── App.tsx           # Editor example (create store + render components)
    └── vite-env.d.ts
```

`src/App.tsx` creates the editor's data source via `createStore`:

```tsx
import createStore from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/style.css';

const store = createStore({
  key: 'YOUR_LICENSE_KEY', // 👈 replace with your YDesign License Key
});
```

> 🔑 The `key` in the templates is a placeholder. During local development you can keep the placeholder to get the UI running; replace it with your **YDesign License Key** for production use.

---

## Don't want the scaffold?

The scaffold just saves you a few lines of config. To add the editor to an **existing project**, just install the package — no scaffold needed:

```bash
npm install @ydesign/react-editor
```

See [Overview · Quick start](./overview#quick-start) for the integration code (one-line app / composition / headless).

---

## Next steps

- 👉 [Editor configuration](./config) — canvas size, units, init options
- 👉 [Customizations](./customizations) — replace / extend UI components
- 👉 [Side panel overview](./side-panel/overview) — using the 10 built-in panels
- 👉 [Store API](./store-api/store) — read/write canvas state, import/export
- 👉 [Theme & UI styling](./theme) — dark mode and style customization

Have a question or a feature request? Open an issue on [GitHub Issues](https://github.com/liaojunhao/react-fabric-editor/issues).
