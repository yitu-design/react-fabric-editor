---
id: getting-started
title: Getting Started
sidebar_position: 2
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Getting Started

`create-ydesign` is a **canvas-editor project scaffold**, built specifically for spinning up [`@ydesign/react-editor`](./overview#ydesignreact-editor)-based editor projects fast.

It ships several **vertical-scenario templates** (full design editor / minimal editor / photo editor). Each scenario is planned to be available in both **React** and **Vue**, in either **JavaScript** or **TypeScript**.

> 🚧 Only the **React** flow is wired up for now. The **Vue** version is still under development — picking it will print a notice and exit. Stay tuned.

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
2. **Overwrite?** (only when the target directory is non-empty) — "Remove existing files and continue / Ignore files and continue / Cancel"
3. **Package name** — asked only when the project name isn't a valid npm package name; auto-converted by default
4. **Select a framework** — `React` / `Vue` (under development)
5. **Select a variant** — `TypeScript` / `JavaScript`
6. **Select a template** — see [Available templates](#available-templates) below
7. **Install with `<pm>` and start now?** — pick `Yes` to automatically run `install` + `dev`; pick `No` to just generate the project and print the next commands

Here's the full flow (React + TypeScript + editor as an example):

```bash
✔ Project name:        my-editor
✔ Select a framework:  React
✔ Select a variant:    TypeScript
✔ Select a template:   editor
✔ Install with npm and start now?  Yes

Scaffolding project in /Users/you/my-editor...
Installing dependencies with npm...
Starting dev server...

  VITE  ready in 284 ms
  ➜  Local:   http://localhost:5173/
```

If you pick **Vue** at the framework step, the CLI prints a notice and exits:

```bash
🚧 The Vue version is still under development. Stay tuned!
   Currently available: React (JavaScript / TypeScript)
```

---

## Specifying the project name and template directly

If you already know the project name and template, you can **skip the prompts** with command-line arguments:

<Tabs groupId="package-manager">
  <TabItem value="npm" label="npm" default>

```bash
# note: npm needs an extra -- to forward args to the scaffold
npm create ydesign@latest my-editor -- --template react-editor-ts
```

  </TabItem>
  <TabItem value="pnpm" label="pnpm">

```bash
pnpm create ydesign my-editor --template react-minimal
```

  </TabItem>
  <TabItem value="yarn" label="Yarn">

```bash
yarn create ydesign my-editor --template react-photo-ts
```

  </TabItem>
</Tabs>

> ⚠️ **About that `--` with `npm`:** `npm create` consumes its own arguments first; everything after `--` is passed through to `create-ydesign`. So with npm you must put `--` before `--template`, while **pnpm / yarn don't need it**.

`--template` (short: `-t`) follows the **`<framework>-<scenario>[-ts]`** naming. **JavaScript versions have no suffix; TypeScript versions end with `-ts`** (matching `create-vite`'s convention):

- `react-editor-ts` / `react-editor`
- `react-minimal-ts` / `react-minimal`
- `react-photo-ts` / `react-photo`

---

## Available templates

Each scenario template ships in both **TypeScript** and **JavaScript**:

| Scenario                                                          | Description                                                                            | TypeScript                                                  | JavaScript                                               |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------- |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>editor</code>  | Full design editor: topbar + side panel + toolbar + canvas + i18n + theme switching    | <code style={{whiteSpace:'nowrap'}}>react-editor-ts</code>  | <code style={{whiteSpace:'nowrap'}}>react-editor</code>  |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>minimal</code> | Minimal runnable editor: toolbar + canvas + zoom buttons only                          | <code style={{whiteSpace:'nowrap'}}>react-minimal-ts</code> | <code style={{whiteSpace:'nowrap'}}>react-minimal</code> |
| <code style={{whiteSpace:'nowrap',fontWeight:600}}>photo</code>   | Photo editor mode: upload / photos / masks / filters                                   | <code style={{whiteSpace:'nowrap'}}>react-photo-ts</code>   | <code style={{whiteSpace:'nowrap'}}>react-photo</code>   |

Every template is a standard **Vite + React 18** project that includes:

- `@ydesign/react-editor` and the required peer dependencies (react, mobx, mobx-react-lite, mobx-state-tree, styled-components, etc.) preconfigured
- The editor stylesheet import: `import '@ydesign/react-editor/style.css'`
- A ready-to-run `src/App.tsx` (or `src/App.jsx`) example

> 🚧 **Vue templates** (`vue-editor-ts` / `vue-editor`, etc.) are under development and will ship alongside `@ydesign/vue-editor`.

---

## CLI options

| Option                  | Description                                                                  |
| ----------------------- | ---------------------------------------------------------------------------- |
| `-t, --template <name>` | Pick a template (skips the framework/variant/template prompts), e.g. `react-editor-ts` |
| `--overwrite`           | Clear the target directory and continue if it's non-empty                    |
| `--install`             | Automatically install dependencies and start the dev server after scaffolding |
| `--no-install`          | Skip auto-install; just scaffold the project and print the next commands    |
| `-h, --help`            | Show help                                                                    |

> ℹ️ Auto-install **uses your current package manager**: `npm create ydesign` runs `npm install` + `npm run dev`; `yarn create ydesign` runs `yarn` + `yarn dev`; `pnpm create ydesign` runs `pnpm install` + `pnpm dev`.

---

## Running the project

If you answered **Yes** to "Install and start now?", the scaffold installs dependencies and starts the dev server for you — nothing else to do.

If you picked **No**, follow the printed commands:

```bash
cd my-editor
npm install
npm run dev
```

Open the browser to see the editor. The generated project structure looks roughly like this (using `react-minimal-ts` as an example):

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

The JavaScript variant (`react-minimal`) ships without `tsconfig.*` or `vite-env.d.ts`, with `.jsx` source files:

```
my-editor/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    └── App.jsx
```

`src/App.tsx` (or `App.jsx`) creates the editor's data source via `createStore`:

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
