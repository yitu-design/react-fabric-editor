# @ydesign/psd-import

> Convert Photoshop `.psd` files into **Ydesign design JSON** for `@ydesign/react-editor` / Fabric.

[![npm version](https://img.shields.io/npm/v/@ydesign/psd-import.svg)](https://www.npmjs.com/package/@ydesign/psd-import)
[![license](https://img.shields.io/npm/l/@ydesign/psd-import.svg)](./LICENSE)

🚧 **Beta / early scaffold.** Common text and raster layers work; vectors, smart objects, and advanced effects are still evolving. See the [PSD import docs](https://ydesign.dev/docs/export-import/psd-import).

## Install

```bash
pnpm add @ydesign/psd-import
# or
npm install @ydesign/psd-import
```

### Node.js note

Raster decoding needs a canvas implementation. In Node, install `canvas` and initialize once before calling `psdToJson`:

```ts
import 'ag-psd/initialize-canvas';
import { psdToJson } from '@ydesign/psd-import';
```

Browsers use the built-in canvas — no extra step.

## Usage

```ts
import { psdToJson } from '@ydesign/psd-import';

const buffer = await file.arrayBuffer();
const json = await psdToJson({ psd: buffer });

store.loadJSON(json);
```

Return value matches the multi-page design document shape:

```ts
{
  width: number;
  height: number;
  fonts: unknown[];
  pages: [{ id, name?, objects, width, height, background?, ... }];
  activePageId: string;
  unit?: string;
  dpi?: number;
}
```

## API

### `psdToJson(options)`

| Option | Type | Description |
|--------|------|-------------|
| `psd` | `ArrayBuffer \| Uint8Array` | PSD bytes |
| `pageName?` | `string` | Name of the imported page (default `"Page 1"`) |
| `dpi?` | `number` | Document DPI written into JSON (default `72`) |
| `unit?` | `string` | Unit field (default `"px"`) |

On failure throws `Error` with `code: 'IMPORT_FAILED'` and `details.format: 'psd'`.

## Development

```bash
pnpm --filter @ydesign/psd-import build
pnpm --filter @ydesign/psd-import typecheck
```
