---
id: fonts-consistency
title: Fonts & text consistency
---

# Fonts & text consistency

One of the most common complaints with a design editor: **"It looks fine on my laptop — why does the text layout break on someone else's browser or the server-side export?"**

Fonts are a deep pit. This page walks through the consistency problems Ydesign commonly runs into with text and fonts, the recommended patterns, and a checklist to debug issues when they come up.

---

## What does "the problem" look like?

Typical symptoms:

- 🍎 Line height looks fine on macOS, but on Windows the same paragraph is pushed down by 2–4 pixels per line
- 🅱️ "Bold" looks thick in Chrome but thin in Safari
- 🌐 The browser preview looks right, but the PNG exported by [Cloud Render API](../export-import/cloud-render-api) has its text **shifted down** or wrapping at a different position
- 🔤 A user uploads a custom font and the rendered weight is completely different from what they expected

In almost every case, the root cause is one of three:

1. **Bad / inconsistent metadata inside the font file** (wrong `usWeightClass`, mismatched vertical metrics)
2. **Different weights / styles of the same family incorrectly registered as separate font families** (e.g. `FiraSans-Bold` vs `FiraSans-Regular` treated as two families)
3. **Browsers silently synthesize a fake bold/italic when the real variant can't be found** — the synthesis algorithm differs per browser

All three apply whether you render client-side with Fabric or server-side through Fabric on Node. Let's break them down.

---

## Declare fonts correctly: one fontFamily, many variants

**The golden rule**: different weights (Regular / Bold / Black) and styles (Normal / Italic) of the same family **must be declared under the same `fontFamily` as multiple styles**, not as separate font families.

Ydesign's [`addGlobalFont`](../config#how-to-manage-fonts) supports this natively:

### ✅ Recommended: merge multiple files under one `fontFamily`

```ts
import { addGlobalFont } from '@ydesign/react-editor';

addGlobalFont({
  fontFamily: 'FiraSans',
  styles: [
    {
      src: 'url(/fonts/FiraSans-Regular.ttf)',
      fontStyle: 'normal',
      fontWeight: 'normal',   // 400
    },
    {
      src: 'url(/fonts/FiraSans-Italic.ttf)',
      fontStyle: 'italic',
      fontWeight: 'normal',
    },
    {
      src: 'url(/fonts/FiraSans-Bold.ttf)',
      fontStyle: 'normal',
      fontWeight: 'bold',     // 700
    },
    {
      src: 'url(/fonts/FiraSans-BoldItalic.ttf)',
      fontStyle: 'italic',
      fontWeight: 'bold',
    },
  ],
});
```

With this setup:

- The user sees **one "FiraSans"** in the toolbar
- Clicking "Bold" makes the browser load the Bold file — **no synthetic fake-bold**
- `store.toJSON()` emits `fontFamily: 'FiraSans'` + `fontWeight: 'bold'`, which any consumer (including Cloud Render) can match to the correct Bold file

### ❌ Wrong: treat each weight as a separate family

```ts
// DON'T — causes consistency problems
addGlobalFont({ fontFamily: 'FiraSans-Regular', url: '/fonts/FiraSans-Regular.ttf' });
addGlobalFont({ fontFamily: 'FiraSans-Bold',    url: '/fonts/FiraSans-Bold.ttf' });
```

Why is this wrong?

- The user picks "FiraSans-Regular" and clicks Bold → the browser sees no bold variant under that family and **synthesizes a fake bold**, which looks different from the real Bold file
- The cloud renderer sees `fontFamily: 'FiraSans-Regular'` + `fontWeight: 'bold'`, also synthesizes a fake bold, and the result **diverges from the client**
- When switching between regular and bold, the fontFamily name changes in `store.toJSON()`, making templates brittle

### Variable fonts (single file)

If you're using a variable font (one `.ttf` / `.woff2` containing the whole family), one `addGlobalFont` call with a `url` is enough:

```ts
addGlobalFont({
  fontFamily: 'FiraSans',
  url: '/fonts/FiraSans-VariableFont_wght.ttf',
});
```

The browser picks the right weight from the file on its own.

### Per-user fonts (end up in the design JSON)

For fonts that belong to a specific user, use [`store.addFont`](../store-api/store#fonts):

```ts
store.addFont({
  fontFamily: 'MyCustomSans',
  url: 'https://your-cdn.com/fonts/my-custom-sans.woff2',
});
```

The signature supports the same `styles` array shape as `addGlobalFont`. These fonts are serialized with `store.toJSON()`, so anyone reopening the design loads the same files.

---

## Font file quality itself

Even with correct declarations, **bad metadata inside the font files** causes platform divergence. Check these three things:

### ① `usWeightClass` must match the declared `fontWeight`

Every font writes a `usWeightClass` into its `OS/2` table (100 / 200 / … / 700 / … / 900). CSS `fontWeight: bold` maps to 700. **If your "Bold" file has `usWeightClass: 500`, the browser may not consider it bold and will synthesize a fake bold instead.**

How to check:

- Online: [Wakamai Fondue](https://wakamaifondue.com/) — drop the file, see all metadata
- CLI: `ttx MyFont.ttf` → inspect `OS_2.usWeightClass`

### ② Vertical metrics must be consistent within a family

Regular, Bold, and Italic **must share the same ascender / descender / line-gap**, otherwise switching weights makes line heights "jump" and multi-line text shifts its baseline. This is **the most common cause** of macOS/Windows line-height differences.

Open the files in FontForge / fonttools and verify the `hhea` and `OS/2` tables match across a family.

### ③ Name table alignment

- `fontFamily` must **exactly match** the string you pass to `addGlobalFont({ fontFamily })` (case / underscores / spaces all matter)
- Within a family, different style files should share the same `Family Name` and differ only in `Subfamily Name` (Regular / Bold / Italic / Bold Italic)

### ④ Format suggestions

- **Modern browsers + cloud-render server**: prefer `.woff2` (best compression)
- **Fallback compatibility**: `.ttf` / `.otf`
- **Avoid**: EOT (IE only), SVG fonts (deprecated)

---

## When do you need to "normalize" fonts?

If you hit any of these, the font files themselves are broken and need a one-time fix:

1. The same paragraph has different line heights on Mac vs Windows
2. Switching weights "jumps"
3. [Cloud Render API](../export-import/cloud-render-api) output doesn't match the client preview
4. Third-party / user-uploaded fonts behave weirdly

Common toolchains:

- **[fonttools](https://github.com/fonttools/fonttools) + [gftools](https://github.com/googlefonts/gftools)** — Python, good for automation
- **[FontForge](https://fontforge.org/)** — GUI + scripting, good for one-off fixes
- **[Transfonter](https://transfonter.org/)** — online tool for quick testing / format conversion

A normalization pass typically:

1. Unifies `hhea.ascender` / `hhea.descender` / `hhea.lineGap` across all styles in a family
2. Fixes `OS/2.usWeightClass` / `usWidthClass`
3. Normalizes `name` table entries (Family / Subfamily)
4. Converts to `.woff2` to shrink file size

For production, consider a **font-upload normalization pipeline** — every font gets a pass before it's stored — which is far cheaper than chasing runtime bugs later.

---

## Validating user-uploaded fonts

If your product lets users upload their own fonts (the built-in Text panel has an "Upload font" entry), **validate at upload time**. It's far kinder than letting users design with a broken font and only find out later.

### Client-side quick check

```ts
// Pseudocode: use opentype.js to inspect metadata up-front
import opentype from 'opentype.js';

async function validateFontFile(file: File) {
  const buffer = await file.arrayBuffer();
  const font = opentype.parse(buffer);

  const familyName = font.names.fontFamily.en;
  const weight = font.tables.os2.usWeightClass;
  const ascender = font.tables.hhea.ascender;
  const descender = font.tables.hhea.descender;

  // 1) family name must not collide with an existing global font
  if (globalFonts.some(f => f.fontFamily === familyName)) {
    return { ok: false, reason: `Duplicate font family: ${familyName}` };
  }

  // 2) weight must be a legal value
  if (weight < 100 || weight > 900) {
    return { ok: false, reason: `Unexpected usWeightClass: ${weight}` };
  }

  // 3) sanity-check vertical metrics
  if (ascender <= 0 || descender >= 0) {
    return { ok: false, reason: 'Invalid vertical metrics' };
  }

  return { ok: true, familyName, weight };
}
```

### Server-side normalization (recommended)

Client-side checks miss many details (cross-style consistency, cross-browser divergence). A **server-side normalization pass at ingest time** is the robust solution:

1. User uploads the file to your backend (see [Upload panel](../side-panel/upload) for a custom `setUploadFunc`)
2. The backend runs it through `fonttools` to unify metrics, fix the weight class, convert to woff2
3. The normalized file goes to your OSS / CDN
4. Persist `{ fontFamily, url }` back to your business store

### Handle load failures

Even with validation, production will occasionally hit "font load timeout". Use [`setFontLoadTimeoutCallback`](../config#font-load-timeout-callback) to give user feedback:

```ts
import {
  setFontLoadTimeout,
  setFontLoadTimeoutCallback,
} from '@ydesign/react-editor';
import { message } from 'antd';

setFontLoadTimeout(15_000);        // 15s timeout
setFontLoadTimeoutCallback(msg => {
  message.warning(`Font load timeout: ${msg}`);
});
```

---

## A note specific to cloud rendering

The Node side of [Cloud Render API](../export-import/cloud-render-api) **cannot access fonts installed on your machine**, so every non-system font used in the design must be declared in the request body's `fonts` array:

```js
fetch('https://api.ydesign.com/api/render/image', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer YOUR_API_KEY' },
  body: JSON.stringify({
    json: store.toJSON(),
    format: 'jpeg',
    fonts: [
      // Every fontFamily + every real font file URL
      {
        fontFamily: 'FiraSans',
        url: 'https://your-cdn.com/fonts/FiraSans-Regular.ttf',
      },
      // ⚠️ If the design uses Bold, list the Bold file separately too
      {
        fontFamily: 'FiraSans',
        url: 'https://your-cdn.com/fonts/FiraSans-Bold.ttf',
      },
    ],
  }),
});
```

A convenient shortcut is to serialize `store.fonts` directly (assuming you registered them with the `styles` array where each entry has its own URL):

```ts
fonts: store.fonts.flatMap(f =>
  (f.styles || [{ src: f.url }]).map(s => ({
    fontFamily: f.fontFamily,
    url: s.src.replace(/^url\(|\)$/g, '').replace(/['"]/g, ''),  // strip `url('...')` wrapping
  }))
)
```

---

## Debugging checklist

When a user reports "the text looks weird", walk this list — it catches ~90% of issues:

1. Open DevTools → Network → Font. Does the file **load 200** with **no CORS error**?
2. Call `isFontLoaded('MyFont')` to confirm it actually loaded ([`@ydesign/react-editor/utils/fonts`](../store-api/utils#i18n--fonts--loaders))
3. Drop the file into [Wakamai Fondue](https://wakamaifondue.com/) and confirm `usWeightClass` matches your declaration
4. Compare `ascender` / `descender` across weights in the same family (via `ttx` or FontForge)
5. For cloud render issues, check the request body's `fonts` array — does it include **every** weight the design uses?
6. Finally, double-check the `fontFamily` string spelling and whether the browser is silently synthesizing a fake bold / italic

---

## See also

- 👉 [Editor Configuration · Font management](../config#how-to-manage-fonts) — full `addGlobalFont` / `removeGlobalFont` / `replaceGlobalFonts` API
- 👉 [Store API · Fonts](../store-api/store#fonts) — `store.addFont` / `store.loadFont`
- 👉 [Utility Functions · fonts](../store-api/utils#i18n--fonts--loaders) — `isFontLoaded` / `loadFont` / `injectCustomFont`
- 👉 [Cloud Render API](../export-import/cloud-render-api) — declaring fonts for server-side rendering
- 👉 [CORS](./cors) — headers required for font files
