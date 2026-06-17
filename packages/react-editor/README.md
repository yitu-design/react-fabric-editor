# Ydesign

https://ydesign.com/

JS framework for making your own canva-like design editors.

## Install

```bash
npm install @ydesign/react-editor
```

## Demo app

```js
import { createDemoApp } from '@ydesign/react-editor/ydesign-app';

const { store } = createDemoApp({
  container: document.getElementById('root'),
  key: 'YOUR_API_KEY', // you can create it here: https://ydesign.com/cabinet/
});
```

## Build Output

`pnpm build` runs two Vite configs and produces two kinds of artifacts in `dist/`:

| Artifact | Config | Format | Use case |
|----------|--------|--------|----------|
| `dist/**/*.js` (multi-entry) | `vite.config.ts` | ESM | npm / bundler imports (`import … from '@ydesign/react-editor/…'`) |
| `dist/react-editor.bundle.js` | `vite.config.bundle.ts` | UMD | CDN / `<script>` / single-file, self-contained bundle |

### ESM (`dist/**/*.js`)

- **Multi-entry layout** — mirrors `src/` (e.g. `dist/toolbar/zoom-buttons.js`), with shared deps in `dist/vendor/`.
- **Minification** — identifiers are shortened and dead code is removed, but **whitespace is kept on purpose**. In Vite lib mode with `formats: ['es']`, stripping whitespace would remove `/* @__PURE__ */` annotations and break tree-shaking for consumers.
- **Peer deps are external** — `react`, `react-dom`, `antd`, `mobx`, etc. are not bundled; the host app provides them.
- **`@ydesign/core` is external** — not bundled into ESM output; installed automatically via `@ydesign/react-editor`'s `dependencies`.
- **`pnpm dev`** only runs `vite build --watch` (ESM). It does not rebuild `react-editor.bundle.js`.

### UMD bundle (`dist/react-editor.bundle.js`)

- **Fully minified** — including whitespace removal.
- **Self-contained** — React, mobx, antd, and other runtime deps are inlined.
- **Global** — exposed as `window.YDesignEditor` when loaded via `<script>`.
- Import path: `@ydesign/react-editor/bundle`.

### Which one to use?

- **App with a bundler (Vite, Webpack, etc.)** → ESM subpath imports; your bundler will tree-shake and minify again at app build time.
- **CDN, playground, or no bundler** → UMD bundle + `dist/style.css`.

## Dependencies

This package splits runtime deps into two groups. The `create-ydesign` scaffold templates follow the same rules.

### Peer dependencies (listed in the scaffold `package.json`)

`react`, `react-dom`, `antd`, `mobx`, `mobx-react-lite`, `mobx-state-tree`, and `styled-components` are **peer dependencies**. They are **not** bundled into the ESM build; your app must install them.

The scaffold explicitly lists these because:

- **npm 6 and below** do not auto-install peer dependencies.
- **pnpm** usually expects peer deps to be declared in the host app's `package.json`.
- It makes the required stack obvious at a glance.

### `@ydesign/core` (not listed in the scaffold)

`@ydesign/core` is a **`dependencies` entry of `@ydesign/react-editor`**, not a peer dependency. When you run:

```bash
npm install @ydesign/react-editor
```

`@ydesign/core` is installed automatically as a transitive dependency on **all npm versions** (unlike peers on npm 6).

That is why the scaffold templates only import from `@ydesign/react-editor` and do **not** add `@ydesign/core` to `dependencies` — you do not need to manage the canvas core for a standard integration.

**When you do need to add it yourself:** if your app imports `@ydesign/core` directly (e.g. custom Handlers, `nanoid`, `ITemplate`), add it explicitly:

```bash
pnpm add @ydesign/core
# or: npm install @ydesign/core
```

This is required under **pnpm strict mode** when importing a package that is only a transitive dependency.

For scaffold projects created with `create-ydesign`, see also [create-ydesign · 依赖说明](https://github.com/liaojunhao/react-fabric-editor/blob/master/packages/create-ydesign/README.md#依赖说明) (Chinese).

## License

1. You can use this package for free for non-commercial products and local development process.
2. For commercial usage you have to buy a licence here: https://ydesign.com/
3. Please respect the copyright.

For more information take a look into [LICENSE.md](/LICENSE.md).
