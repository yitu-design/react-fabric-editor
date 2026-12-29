# @ydesign/psd-import

把 Photoshop `.psd` 转成 YDesign `schemaVersion` 2 设计稿，供 `@ydesign/core` 的 `importDocument` / `importJSON` 加载。

当前能转换文字层和栅格层。图层组会拍平。文字层会按 Photoshop `transform` 还原视觉字号与旋转；浏览器侧若已有图层像素，则优先按图片导入以保留描边等效果。矢量形状、智能对象、调整层和图层效果尚未完整支持。

## 安装

```bash
pnpm add @ydesign/psd-import
```

### Node.js

栅格解码需要 canvas。在 Node 中先安装 `canvas`，并在调用 `psdToJson` 前初始化一次：

```ts
import 'ag-psd/initialize-canvas';
import { psdToJson } from '@ydesign/psd-import';
```

浏览器使用内置 canvas，无需这一步。

## 用法

```ts
import { psdToJson } from '@ydesign/psd-import';
import { createEditor } from '@ydesign/core/headless';

const buffer = await file.arrayBuffer();
const document = await psdToJson({ psd: buffer });

const editor = createEditor();
editor.loadDocument(document);
```

返回值是 schemaVersion 2 文档：

```ts
{
  schemaVersion: '2.1.0';
  pages: [{ id, name?, width, height, background, children }];
  fonts: [{ fontFamily }];
  unit?: string;
  dpi?: number;
  custom?: object | null;
}
```

文字层输出 `type: "text"`，坐标为 `x` / `y` / `rotation`。图片层输出 `type: "image"`，`src` 为 PNG data URL。页面背景写在 `page.background`，元素在 `page.children`。

输出前会用 `@ydesign/schema` 的完整模式校验。

## API

### `psdToJson(options)`

| Option | Type | Description |
|--------|------|-------------|
| `psd` | `ArrayBuffer \| Uint8Array` | PSD 字节 |
| `pageName?` | `string` | 导入页名称，默认 `"Page 1"` |
| `dpi?` | `number` | 写入文档的 DPI，默认 `72` |
| `unit?` | `string` | 单位，默认 `"px"` |

失败时抛出带 `code: 'IMPORT_FAILED'` 且 `details.format: 'psd'` 的错误。

## Development

```bash
pnpm --filter @ydesign/psd-import build
pnpm --filter @ydesign/psd-import typecheck
pnpm --filter @ydesign/psd-import test
```
