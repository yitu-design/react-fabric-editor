# @ydesign/core

设计编辑器内核。文档是唯一事实来源；插件通过命令改文档；渲染器只负责把文档画出来。

- `@ydesign/core`：默认入口，包含无头内核、`FabricRenderer` 和 Fabric 插件
- `@ydesign/core/headless`：无 DOM、无 Fabric 的内核，适合服务端、测试和自定义渲染器
- `@ydesign/core/legacy`：旧版 `Editor + Handlers`，只给尚未迁移的界面使用

存储格式见 [document-schema.md](../../docs/architecture/document-schema.md)。结构定义在 [`@ydesign/schema`](../schema)，本包从现有入口再导出类型。`schemaVersion` 为 `2.1.0`，`2.0.0` 文件仍可读取。

## 安装

```bash
pnpm add @ydesign/core
```

需要 Node.js ≥ 20。

## 最小接入

```ts
import {
  createEditor,
  FabricRenderer,
  createWorkareaPlugin,
  createCustomPlugin,
  createDrawPlugin,
  createShapeControlsPlugin,
  createImageCropPlugin,
  createInpaintPlugin,
} from '@ydesign/core';

const editor = createEditor({
  width: 1080,
  height: 1080,
  renderer: new FabricRenderer(),
  plugins: [
    createWorkareaPlugin(),
    createCustomPlugin(),
    createDrawPlugin(),
    createShapeControlsPlugin(),
    createImageCropPlugin(),
    createInpaintPlugin(),
  ],
});

const unmount = editor.mount(document.getElementById('editor')!);
editor.commands.addRect({ id: 'r1', x: 80, y: 80, width: 200, height: 120, fill: '#2563eb' });
editor.commands.undo();
```

`createEditor` 默认安装历史、编辑、图形、文字、字体、参考线、视口和快捷键。Fabric 相关能力要显式传入，并声明 `renderer: 'fabric'`。

无头场景：

```ts
import { createEditor } from '@ydesign/core/headless';

const editor = createEditor({ width: 800, height: 600 });
editor.commands.addText({ id: 't1', text: 'Hello', x: 40, y: 40 });
const json = editor.commands.exportJSON();
```

## 职责

| 层 | 做什么 | 不做什么 |
| --- | --- | --- |
| 文档 `EditorDocument` | 页面、元素、字体、自定义数据 | 选区、视口、历史栈 |
| 会话 `session` | 当前页、选区、视口、标尺/参考线 | 写入用户文件 |
| 命令 `editor.commands` | 校验锁定与选区，提交事务 | 直接改 Fabric 对象当数据源 |
| 插件 | 注册命令、订阅状态、挂载画布交互 | 另存一份可写文档 |
| 渲染器 | 投影文档、上报拖拽/选区/文字输入 | 决定对齐、撤销、导出策略 |

读取状态：

```ts
const state = editor.getState();
state.document;          // 可保存的设计稿
state.session.selectionIds;
state.session.viewport;  // { zoom, x, y }
state.history;           // { canUndo, canRedo }
editor.subscribe(s => s.session.selectionIds, ids => {});
editor.on('document:changed', ({ document }) => {});
```

## 文档读写

```ts
const json = editor.commands.exportJSON();
editor.commands.importJSON(json);
editor.loadDocument(editor.toJSON());
```

只接受 `schemaVersion` 主版本为 2 的 JSON。主版本不是 2 时抛出 `UnsupportedSchemaVersionError`。未知字段会保留。

## 常用命令

全部内置命令的签名见 [`EditorCommands`](./src/plugin/commands.ts)，参数和返回值都有类型检查。命令由插件提供，未安装对应插件时读取该命令会抛错，不确定时先用 `Reflect.has(editor.commands, name)` 判断。

自定义命令用声明合并加上类型，在插件的 `setup` 中用 `ctx.registerCommand` 注册：

```ts
declare module '@ydesign/core' {
  interface EditorCommands {
    markReviewed(id: string): void;
  }
}
```

选区类命令每次调用只产生一条历史。样式、不透明度和文字样式命令会跳过锁定元素。

| 命令 | 说明 |
| --- | --- |
| `addRect` / `addShape` / `addLine` / `addText` / `addImage` | 添加元素 |
| `updateElement(id, patch)` / `removeElement(id)` | 改或删单个元素 |
| `alignSelection(mode)` | `left` / `center` / `right` / `top` / `middle` / `bottom` |
| `distributeSelection(direction)` | `horizontal` / `vertical`，至少 3 个未锁定元素 |
| `arrangeSelection(mode)` | `forward` / `backward` / `front` / `back` |
| `duplicateSelection` / `deleteSelection` | 复制或删除选区 |
| `groupSelection` / `ungroupSelection` | 组合 / 解组 |
| `lockSelection` / `unlockSelection` | 锁定 / 解锁 |
| `flipSelection('horizontal' \| 'vertical')` | 翻转 |
| `rotateSelection(angle)` | 绕选区中心旋转 |
| `setSelectionStyle(patch)` | 填充、描边、虚线、圆角、投影；矩形和图形还可设置描边位置。选中组时作用于组内元素，投影只设在组上 |
| `setSelectionOpacity(value)` | `0 ~ 1` |
| `setTextStyle` / `toggleTextStyle` | 文字整体或局部样式，包含组内文字 |
| `startTextEditing` / `stopTextEditing` | 进入或结束文字编辑 |
| `setImageMask(mask)` | 图片蒙版，包括组内图片，传 `null` 移除 |
| `setImageFilter(filter)` / `removeImageFilter(type)` | 为选中的图片（包括组内图片）设置或移除一个滤镜，保留其他滤镜；连续调整合并为一条历史 |
| `applyImageCrop` / `applyImageFilters` / `applyImageStroke` | 按 id 整体写入裁剪、滤镜、描边，只支持页面顶层图片 |
| `startImageCrop` / `finishImageCrop` / `cancelImageCrop` / `resetImageCrop` | 进入、完成、放弃本次、重置裁剪，需安装裁剪插件。放弃时不产生历史 |
| `cropSelectedImagesToSquare()` | 居中裁成正方形 |
| `startInpaint(id?)` / `stopInpaint()` | 进入或退出消除笔 |
| `setInpaintMode('brush' \| 'rect' \| 'lasso' \| 'eraser')` | 消除笔模式 |
| `setInpaintBrush(size)` | 画笔大小 |
| `undoInpaint` / `redoInpaint` | 消除笔内部的笔画撤销 |
| `exportInpaint()` | 导出 `{ mask, image }`，给后端处理 |
| `applyInpaintResult(src)` | 把处理结果写回当前图片 `src`，可撤销 |
| `setZoom` / `zoomIn` / `zoomOut` / `zoomToFit` | 视口缩放 |
| `setRulerVisible` / `addGuide` | 标尺与参考线，不写入文件 |
| `setRulerColors({ background, border, text })` | 标尺颜色，用于适配深色主题，不写入文件 |
| `exportJSON` / `importJSON` | 读写 v2 JSON |
| `exportImage` / `exportSVG` / `inspectExport` | 导出位图、SVG，或先做尺寸诊断 |
| `undo` / `redo` | 撤销 / 重做 |

## 图片

滤镜写在 `filters` 数组里。渲染器认识这些 `type`：

`Grayscale`、`BlackWhite`、`Sepia`、`Brownie`、`Vintage`、`Kodachrome`、`Technicolor`、`Polaroid`、`Invert`、`Brightness`、`Contrast`、`Saturation`、`Vibrance`、`HueRotation`、`Noise`、`Pixelate`、`Blur`、`RemoveColor`

```ts
editor.commands.applyImageFilters(id, [
  { type: 'Brightness', brightness: 0.1 },
  { type: 'Blur', blur: 0.3 },
]);
```

未知 `type` 会留在文档里，画布跳过。矩形可用 `setSelectionStyle({ cornerRadius })` 设置圆角。图片不提供圆角。图片描边只接受纯色，支持虚线：无蒙版时由 Fabric 按图片包围盒绘制原生矩形描边；有蒙版时沿蒙版轮廓居中绘制，避免原生矩形描边被蒙版裁掉。矩形和图形可用 `strokeAlign` 设置描边位置：`inside`、`center`、`outside`。描边相对元素几何框绘制，控制器框不随描边加宽。

消除笔需要 `createInpaintPlugin()`：

```ts
editor.commands.startInpaint(imageId);
const payload = await editor.commands.exportInpaint();
// 把 payload.mask / payload.image 交给后端
editor.commands.applyInpaintResult(resultUrl);
```

## Fabric 插件

| 插件 | 作用 |
| --- | --- |
| `createWorkareaPlugin` | 画板、背景、工作区外框选。画板外的元素内容会被裁掉，选框和控制点仍显示在画板外 |
| `createCustomPlugin` | 选框主题、Shift 旋转吸附、hover 外框 |
| `createResizePlugin` | 拖动画板四边调整页面尺寸 |
| `createRulerPlugin` / `createGuidelinesPlugin` | 标尺、参考线、吸附 |
| `createDrawPlugin` | 拖拽绘制矩形、直线、图形 |
| `createShapeControlsPlugin` | 星形、多边形参数控制点 |
| `createImageCropPlugin` | 图片裁剪控件 |
| `createFabricEffectsPlugin` | 图片裁剪参数、滤镜、描边命令，写入文档 |
| `createInpaintPlugin` | 消除笔 |

自定义 Fabric 插件：

```ts
import { defineFabricPlugin } from '@ydesign/core';

const plugin = defineFabricPlugin({
  name: 'demo-selection-style',
  setupCanvas(canvas) {
    canvas.selectionBorderColor = '#2563eb';
  },
});
```

## 默认快捷键

`mod` 为 ⌘ 或 Ctrl。焦点在输入框、正在裁剪或绘制时不响应画布快捷键。

| 快捷键 | 行为 |
| --- | --- |
| `mod+A` / `Esc` | 全选 / 取消选中 |
| `mod+Z` / `mod+Shift+Z` | 撤销 / 重做 |
| `mod+G` / `mod+Shift+G` | 组合 / 解组 |
| `mod+D` | 复制 |
| `Delete` / `Backspace` | 删除 |
| 方向键 | 移动选区 |
| `mod` + 滚轮 | 缩放 |

## 目录

| 路径 | 职责 |
| --- | --- |
| `src/headless.ts` | 无头入口 |
| `src/models/` | 文档 Schema、几何、文字、导出计算 |
| `src/store/` | 快照与订阅 |
| `src/plugin/` | 插件运行时 |
| `src/plugins/` | 通用插件与 Fabric 插件 |
| `src/renderer/` | `Renderer` 接口与 `FabricRenderer` |
| `src/legacy.ts` | 旧 Editor 入口 |

示例：仓库根目录运行 `pnpm dev:v2`。

更新记录见 [CHANGELOG.md](./CHANGELOG.md)。

## License

[MIT](./LICENSE) © junhaoliao
