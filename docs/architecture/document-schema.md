# 文档数据格式（v1.0.0 定稿）

v2 JSON 是唯一的存储格式。结构定义以 [`@ydesign/schema`](../../packages/schema) 为准：Zod schema、TypeScript 类型和 [`design.schema.json`](../../packages/schema/design.schema.json)。`@ydesign/core` 继续从现有入口再导出这些类型。本文把会写入用户文件的字段一次列清，作为 v1.0.0 的冻结清单。

- **当前版本**：`schemaVersion: "2.1.0"`。产品版本号与 schema 版本分开。`2.0.0` 文件继续可读。
- **读写入口**：`exportJSON` / `importJSON` / `editor.toJSON()`。只接受 `schemaVersion` 主版本为 2 的 JSON。
- **校验**：编辑器加载用 `@ydesign/schema` 的宽松模式；AI 生成和 PSD 等转换器输出用完整模式。JSON Schema 给外部工具和模型使用。
- **兼容规则**：读取时忽略未知字段；未知元素写成 `type: "unknown"` 并保留 `raw`。只新增可选字段时升次版本（如 `2.1.0`）；改已有字段含义或删除字段时升主版本。
- **缺省**：值为默认且可省略的字段，写出时可以不出现。读取时按本文缺省值解释。

几何约定：原点在页面左上角，旋转绕元素中心、顺时针、`[0, 360)`，组内坐标相对组左上角。斜切顺序与 Fabric 一致：先 `skewY`，再 `skewX`，再缩放与翻转。

## 1. 文档根

| 字段 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `schemaVersion` | `"2.1.0"` | 必填 | 主版本不是 2 时拒绝加载。`2.0.0` 仍可读 |
| `pages` | `DesignPage[]` | 必填 | 至少一页才能编辑 |
| `fonts` | `FontResource[]` | `[]` | 文档用到的字体 |
| `unit` | `string` | `"px"` | 页面尺寸单位 |
| `dpi` | `number` | `72` | 文档 DPI |
| `custom` | `object \| null` | `null` | 业务自定义数据，内核不解释 |

不写入文件：选区、视口、裁剪/绘制暂态、预览、历史、插件开关。

## 2. 页面 `DesignPage`

| 字段 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 必填 | 页 ID |
| `name` | `string` | 可省略 | 页名 |
| `width` / `height` | `number` | 必填 | 页面尺寸 |
| `background` | `Paint` | 必填 | 纯色或渐变 |
| `children` | `DesignElement[]` | `[]` | 自下而上，末尾在最上层 |
| `custom` | `object` | 可省略 | 页级自定义数据 |

## 3. 公共几何与外观 `BaseElement`

所有元素都有这些字段。

| 字段 | 类型 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `id` | `string` | 必填 | 元素 ID |
| `type` | `string` | 必填 | 见第 5 节 |
| `name` | `string` | 可省略 | 图层名 |
| `x` / `y` | `number` | 必填 | 未旋转包围盒左上角；中心为 `(x + width/2, y + height/2)` |
| `width` / `height` | `number` | 必填 | 未缩放尺寸。直线的 `height` 恒为 `0` |
| `rotation` | `number` | `0` | 顺时针角度 |
| `scaleX` / `scaleY` | `number` | `1` | 绕中心缩放。无斜切的矩形/图形/图片在画布缩放后通常折进宽高，此时为 `1` |
| `opacity` | `number` | `1` | `0 ~ 1` |
| `visible` | `boolean` | `true` | |
| `locked` | `boolean` | `false` | |
| `flipX` / `flipY` | `boolean` | `false` | 为 false 时可省略 |
| `skewX` / `skewY` | `number` | `0` | 斜切角度（度）。为 0 时可省略。画布回写会把 `skewY` 折成等价的 `skewX` |
| `shadow` | `ShadowStyle` | 可省略 | `{ color, blur, offsetX, offsetY }`，单位为页面像素，不随缩放旋转翻转变化 |
| `custom` | `object` | 可省略 | 元素级自定义数据 |

## 4. 共用值类型

**`Paint`**：CSS 颜色字符串（含 `rgba` / `transparent`），或渐变：

```ts
{ type: 'linear' | 'radial'; angle?: number; stops: { offset: number; color: string }[] }
```

线性渐变 `angle`：`0` 左→右，`90` 上→下，顺时针。径向渐变忽略 `angle`。

**描边共用字段**（矩形、图形、直线、文字、图片按各自类型取用）：

| 字段 | 说明 |
| --- | --- |
| `stroke` | `Paint`；直线只接受纯色字符串 |
| `strokeWidth` | 文档像素。画布按 `strokeUniform` 绘制，不随元素缩放 |
| `strokeDash` | 实线段与间隔，单位为描边宽度的倍数；缺省为实线 |
| `strokeCap` | `butt` / `round` / `square`，缺省 `butt` |
| `strokeJoin` | `miter` / `round` / `bevel`，缺省 `miter` |
| `strokeAlign` | `inside` / `center` / `outside`。位置相对元素几何框（控制器框），不随描边加宽选框。矩形和图形缺省 `center`。图片、直线和文字不使用；已写出的图片若带此字段，读取时保留，渲染时忽略 |

## 5. 元素类型

### `rect`

`fill` 必填。可选：`stroke`、`strokeWidth`、`strokeDash`、`strokeCap`、`strokeJoin`、`strokeAlign`、`rx`、`ry`（圆角，文档像素）。

### `shape`

`geometry` 与 `fill` 必填。描边字段同矩形，但没有 `rx` / `ry`。可选 `strokeAlign`。

```ts
geometry:
  | { kind: 'ellipse' }
  | { kind: 'polygon'; sides: number }                 // 三角形即 sides: 3；sides 3～20
  | { kind: 'star'; points: number; innerRatio: number } // points 3～20，innerRatio 0.1～0.95
  | { kind: 'path'; d: string; viewBox: [number, number] }
```

保存参数而不是顶点，图形才能再调整边数和内径。`path` 的 `viewBox` 是路径自身尺寸，元素 `width` / `height` 负责拉伸。

### `line`

`width` 为长度，`height` 恒为 `0`，方向由 `rotation` 表示。`stroke`、`strokeWidth` 必填。可选：`strokeDash`、`strokeCap`、`startMarker`、`endMarker`。端点样式：`none` / `arrow` / `triangle` / `circle`。

### `text`

`text`、`fontFamily`、`fontSize`、`fill` 必填。`width` 决定换行；`height` 由排版写出，加载后可能被重新测量。

| 字段 | 缺省 | 说明 |
| --- | --- | --- |
| `fontWeight` | `'normal'` | `'normal' \| 'bold' \| number` |
| `fontStyle` | `'normal'` | `'normal' \| 'italic'` |
| `underline` / `linethrough` | `false` | |
| `charSpacing` | `0` | 字号的千分之一 |
| `textAlign` | `'left'` | `'left' \| 'center' \| 'right' \| 'justify'` |
| `lineHeight` | `1.2` | 行高倍数。旧文件缺省按 Fabric 的 `1.16` 读入 |
| `splitByGrapheme` | 新建 `true` | 旧文件缺省按 `false` 读入 |
| `stroke` / `strokeWidth` | 可省略 | 先画描边再画填充 |
| `styles` | 可省略 | 局部样式，见下 |

```ts
styles: { start: number; end: number; style: TextCharStyle }[]
```

`start` / `end` 按用户看到的字计数，换行符算一个，区间为 `[start, end)`。只记录与整体不同的属性。

### `image`

`src` 必填。

| 字段 | 说明 |
| --- | --- |
| `originalSrc` | 高清原图。画布用 `src` 预览，导出时替换 |
| `crop` | `{ x, y, width, height }`，源图像素坐标 |
| `mask` | 复用 `ShapeGeometry`，贴合当前图片包围盒。构图配合 `crop` |
| `filters` | 见下。未知 `type` 原样保存，渲染时跳过 |
| `stroke` / `strokeWidth` / `strokeDash` | 描边只接受纯色。无蒙版时由 Fabric 绘制原生矩形描边；有蒙版时沿蒙版轮廓居中描边 |

渲染器认识的滤镜 `type`：`Grayscale`、`BlackWhite`、`Sepia`、`Brownie`、`Vintage`、`Kodachrome`、`Technicolor`、`Polaroid`、`Invert`、`Brightness`、`Contrast`、`Saturation`、`Vibrance`、`HueRotation`、`Noise`、`Pixelate`、`Blur`、`RemoveColor`。参数名与 Fabric 滤镜构造参数一致，例如 `{ type: 'Blur', blur: 0.3 }`、`{ type: 'Brightness', brightness: 0.1 }`。每项都是带 `type` 的对象；未知 `type` 与附加字段原样保存。

### `group`

`children` 必填。子元素坐标相对组左上角。组可以有缩放、旋转、翻转、斜切；解组时折算到子元素。

### `unknown`

导入时无法识别的类型。`originalType` 为原始类型名，`raw` 为原始对象。画布不渲染，再导出时原样写回。

## 6. 字体 `FontResource`

| 字段 | 说明 |
| --- | --- |
| `fontFamily` | 必填 |
| `name` | 显示名，缺省为 `fontFamily` |
| `url` | 单文件地址 |
| `styles` | `[{ src, fontStyle?, fontWeight? }]`，`src` 为 CSS 写法 |
| `img` | 列表预览图 |

旧文件里多出来的字体字段会原样保留。

## 7. v1.0.0 冻结与后续扩展

**会写入用户文件：**

- 根字段、页面、公共几何（含 `skewX` / `skewY`）
- `rect` / `shape` / `line` / `text` / `image` / `group` / `unknown`
- `geometry` 四种 `kind`、直线端点、文字局部样式
- `originalSrc`、`crop`、`mask`、已知滤镜
- `Paint`、`shadow`、`custom`、`fonts`、矩形和图形的描边位置 `strokeAlign`

**以后只以新增可选字段加入：**

- 图形内文字
- 多边形 / 星形圆角 `cornerRadius`
- 节点编辑产生的逐点路径（现有 `path` 仍可用）
- 布尔运算结果（结果仍应落成 `shape` 或 `path`）

这些扩展不得改已有字段含义。`2.1.0` 已加入矩形和图形的描边位置 `strokeAlign`。旧的 `2.0.0` 文件继续可读。图片不提供圆角。
