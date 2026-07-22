---
id: theme
title: Theme & UI styling
sidebar_position: 4
---

# Theme & UI styling

`@ydesign/react-editor` UI is driven by **built-in shadcn components + semantic CSS variables**. Import one stylesheet, then use the built-in theme API for light/dark and accent presets—or override CSS variables for brand styling.

## Styling stack

| Layer | Stack | Role |
| ----- | ----- | ---- |
| Components | **Built-in shadcn** (Button, Dialog, Select, Tooltip…) | All editor form / feedback UI |
| Tokens | **Semantic CSS variables** (`--primary`, `--background`…) | Color, radius, borders; light/dark and presets write here |
| Utilities | **Tailwind CSS v4** (compiled into `style.css`) | Layout, spacing, `dark:` variants |
| Layout shells | **styled-components** | `DesignEditorContainer` / `SidePanelWrap` / `WorkspaceWrap` |
| Theme API | `@ydesign/react-editor/theme` | `useTheme` / `setTheme` / `ThemeSwitcher` |
| Canvas engine | `@ydesign/core` | **No UI stylesheet** |

You do **not** need to install Tailwind, shadcn, or a separate token package:

```ts
import '@ydesign/react-editor/style.css';
```

---

## 1. Quick start: built-in theme switcher

```tsx
import '@ydesign/react-editor/style.css';
import { ThemeSwitcher } from '@ydesign/react-editor/theme';

export function Topbar() {
  return (
    <header>
      <ThemeSwitcher />
    </header>
  );
}
```

Or split the controls:

```tsx
import { ModeToggle, PresetPicker } from '@ydesign/react-editor/theme';

<ModeToggle />
<PresetPicker />
```

Theme state is a **module singleton**, persisted in `localStorage` (`ydl-theme`). `ThemeProvider` is **optional**—only for default values on mount:

```tsx
import { ThemeProvider } from '@ydesign/react-editor/theme';

<ThemeProvider defaultMode="system" defaultPreset="blue">
  <App />
</ThemeProvider>
```

---

## 2. How theming works

```text
setTheme({ mode, preset })
        │
        ▼
  document.documentElement
        ├─ classList.toggle('dark', isDark)
        └─ style.setProperty('--primary', …)
           style.setProperty('--primary-foreground', …)
           style.setProperty('--sidebar-primary', …)
           …
```

| Axis | Values | Effect |
|------|--------|--------|
| `mode` | `'light'` \| `'dark'` \| `'system'` | Toggles `.dark` on `<html>`; `system` follows `prefers-color-scheme` |
| `preset` | `'neutral'` \| `'blue'` \| `'orange'` \| … | Writes `--primary` / `--sidebar-primary` (separate light/dark values) |
| `resolvedMode` | `'light'` \| `'dark'` | Resolved mode when `system` is selected (read-only) |

Presets are listed in `PRESETS` (neutral, amber, blue, cyan, emerald, fuchsia, green, indigo, lime, orange, pink, purple, red, rose, sky, teal, violet, yellow, …). Defaults: `mode: 'light'`, `preset: 'neutral'`.

Base tokens live in package `globals.css` (`:root` / `.dark`). Tailwind dark mode uses `@custom-variant dark (&:is(.dark *))`.

---

## 3. Programmatic control

### 3.1 React: `useTheme`

```tsx
import { useTheme } from '@ydesign/react-editor/theme';

function BrandBar() {
  const { mode, resolvedMode, preset, color, setMode, setPreset, toggleMode } = useTheme();

  return (
    <div>
      <span>
        {resolvedMode} / {preset}
      </span>
      <button type="button" onClick={() => setMode('dark')}>
        Dark
      </button>
      <button type="button" onClick={() => setPreset('orange')}>
        Orange brand
      </button>
      <button type="button" onClick={toggleMode}>
        Cycle light → dark → system
      </button>
      <span style={{ color }}>Accent</span>
    </div>
  );
}
```

### 3.2 Non-React / boot: `setTheme`

```ts
import { setTheme, getTheme, subscribeTheme } from '@ydesign/react-editor/theme';

setTheme({ mode: 'system', preset: 'blue' });

const current = getTheme();

const unsub = subscribeTheme(state => {
  console.log('theme changed', state);
});
```

---

## 4. Brand customization via CSS variables

```css
:root {
  --primary: oklch(0.55 0.18 40);
  --primary-foreground: oklch(0.99 0 0);
  --radius: 0.5rem;
  --font-sans: 'Inter', system-ui, sans-serif;
}

.dark {
  --primary: oklch(0.72 0.14 40);
  --primary-foreground: oklch(0.2 0 0);
}
```

| Variable | Role |
|----------|------|
| `--background` / `--foreground` | Page surface / body text |
| `--card` / `--popover` | Cards, popovers |
| `--primary` / `--primary-foreground` | Primary actions, highlights |
| `--muted` / `--muted-foreground` | Subtle surfaces / secondary text |
| `--border` / `--input` / `--ring` | Borders, inputs, focus ring |
| `--destructive` | Dangerous actions |
| `--sidebar*` | Sidebar tokens |
| `--radius` | Global radius base |

Tailwind semantic colors map to the same tokens: `bg-background`, `text-foreground`, `bg-primary`, `border-border`, …

> If you also use `ThemeSwitcher` / `setTheme({ preset })`, presets will overwrite `--primary` at runtime. Lock a preset, or apply your own `setProperty` without fighting the picker.

---

## 5. Local style overrides

```css
.polotno-app-container {
  background: var(--background);
  color: var(--foreground);
}

.polotno-side-panel-tab.active {
  color: var(--primary);
}

.polotno-workspace-container {
  background: var(--muted);
}
```

Some legacy class names still use the `polotno-` prefix. Prefer semantic variables and Tailwind in new code.

```tsx
<div className="flex h-screen bg-background text-foreground">
  <aside className="w-64 border-r border-border bg-sidebar text-sidebar-foreground">…</aside>
  <main className="flex-1">…</main>
</div>
```

---

## 6. Fonts

| Scope | How |
|-------|-----|
| **UI font** | Override `--font-sans` / `--font-heading`, or set `font-family` on a shell |
| **Canvas text fonts** | Independent; use `store.fonts` — see [Configuration · Fonts](./config#字体管理) |

```css
:root {
  --font-sans: 'Inter', system-ui, sans-serif;
}
```

---

## 7. Notes

1. Always `import '@ydesign/react-editor/style.css'`.
2. Consumers need not install Tailwind; `style.css` already includes compiled utilities. If your app also uses Tailwind v4, avoid clashing semantic color definitions.
3. Dark mode is activated via `<html class="dark">`. Prefer `setTheme` / `ThemeSwitcher` over ad-hoc class toggles.
4. SSR: set `.dark` (and critical variables) before paint to avoid a flash; `useTheme` has a light/neutral server snapshot.
5. `@ydesign/core` canvas is unthemed; page background is design data (`workarea` fill), not UI `--background`.

---

## Further reading

- [Customizations](./customizations) — replace / extend panels and toolbar
- [Product boundaries](./architecture/product-boundaries) — shadcn ships inside react-editor
- [Editor configuration](./config) — uploads, i18n, fonts, backend
- [shadcn/ui Theming](https://ui.shadcn.com/docs/theming)
- [Tailwind CSS v4 Dark mode](https://tailwindcss.com/docs/dark-mode)
