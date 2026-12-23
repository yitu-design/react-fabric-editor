# @ydesign/core

> 设计编辑器核心内核 —— 提供**无引擎依赖的文档/状态/插件内核（`@ydesign/core/headless`）**以及内置的 **[Fabric.js v7](https://fabricjs.com/) 默认渲染器（`FabricRenderer`）**，同时完整保留旧版 `Editor + Handlers` 兼容入口，**零 UI 框架依赖**。

[![npm version](https://img.shields.io/npm/v/@ydesign/core.svg)](https://www.npmjs.com/package/@ydesign/core)
[![license](https://img.shields.io/npm/l/@ydesign/core.svg)](./LICENSE)

## 特性

- 🎨 **统一的 Editor 实例**：通过事件总线驱动 20+ 内置 Handler，覆盖元素操作、图层、缩放、历史、裁剪、参考线、标尺、AI 消除笔等设计编辑器的常见能力
- 🪶 **零样式依赖**：不引入任何 CSS / 组件库，UI 由上层自行实现（如 [`@ydesign/react-editor`](https://www.npmjs.com/package/@ydesign/react-editor)）
- 📐 **类型完备**：全 TypeScript，导出 `EditorConfig` / `ITemplate` / `ILayer` 等核心类型
- 🔌 **可扩展**：Handler 全部继承自 `Base`，业务可继承扩展或注册自定义 Handler

## 安装

```bash
npm install @ydesign/core
# or
pnpm add @ydesign/core
```

> 需要 Node.js ≥ 20，浏览器要求见 `package.json#browserslist`。

## 快速开始

### 方式一：新内核入口（推荐，`@ydesign/core/headless` + 可插拔 `Renderer`）

```ts
import { createEditor } from '@ydesign/core/headless';
import { FabricRenderer } from '@ydesign/core';

const editor = createEditor({
  width: 1080,
  height: 1080,
  renderer: new FabricRenderer(), // 也可替换为自定义 Renderer
});

const unmount = editor.mount(document.getElementById('editor')!);

editor.commands.addRect({ id: 'r1', x: 100, y: 100, width: 200, height: 120, fill: '#2563eb' });
editor.commands.undo();
```

常用命令（选区类命令每次调用只产生一条历史）：

| 命令 | 说明 |
| --- | --- |
| `alignSelection(mode)` | `left` / `center` / `right` / `top` / `middle` / `bottom`；单选相对页面，多选相对选区 |
| `distributeSelection(direction)` | `horizontal` / `vertical`，至少 3 个未锁定元素 |
| `arrangeSelection(mode)` | `forward` / `backward` / `front` / `back` |
| `duplicateSelection(offset?)` / `deleteSelection()` | 复制并选中副本 / 删除 |
| `setSelectionOpacity(value)` | `0 ~ 1`，连续调用自动合并历史 |
| `setZoom(value)` / `zoomIn()` / `zoomOut()` / `zoomToFit()` / `zoomToActualSize()` | 当前比例读取 `state.session.viewport.zoom`，默认范围 0.1～3 |
| `exportJSON(opts?)` / `importJSON(input)` | 导出标准 v2 JSON（`schemaVersion: "2.0.0"`，字段见 [document-schema.md](../../docs/architecture/document-schema.md)） / 导入 JSON（兼容旧版）并重新渲染 |
| `await exportImage(opts?)` / `await exportSVG(opts?)` | 导出位图 Blob（PNG/JPEG/WebP）或矢量 SVG；支持 `multiplier` 或物理尺寸 `size: { width, height, unit, dpi }`（在该范围内等比缩放，DPI 写入 PNG / JPEG 文件）；有图片加载失败时中止，`ignoreMissingImages: true` 则用灰色占位继续；PNG 超出预算（缺省 6400 万像素、单边 32767，可用 `maxArea` / `maxSide` 调整）时自动分条导出，`strategy` 可指定 `direct` / `tiled`；`onProgress(ratio)` 报告进度，`signal` 取消；SVG 默认内嵌字体，`embedFonts: false` 只写地址；自动用 `originalSrc` 替换预览图；缺省为当前页，`pageId` 指定其他页 |
| `inspectExport(opts?)` | 导出前诊断：返回最终像素、预估内存、是否超出客户端安全预算，分辨率偏低的图片（`lowResolutionImages`）与尚未加载、无法判断的图片（`unverifiedImages`） |
| `addShape(props)` / `replaceShape(geometry)` | 添加或替换图形（`ellipse` / `polygon` / `star` / `path`），替换保留位置与样式 |
| `updateShapeGeometry(patch)` | 调整选中图形的 `sides`（3～20）/ `points`（3～20）/ `innerRatio`（0.1～0.95） |
| `addLine(props)` / `swapLineMarkers()` | 添加直线或箭头，可用 `start` / `end` 两个端点；交换两端样式 |
| `setImageMask(mask)` | 为选中的未锁定图片设置或移除（传 `null`）蒙版形状，复用 `ShapeGeometry`。配合原地裁剪调整构图：裁剪时完整显示半透明原图，裁剪框内按蒙版高亮，形状随裁剪框变化。有蒙版时描边沿形状轮廓绘制 |
| `cropSelectedImagesToSquare()` | 把选中的未锁定图片居中裁成正方形，供「圆形」蒙版使用；需安装图片裁剪插件 |
| `startDrawing(tool)` / `cancelDrawing()` | 拖拽绘制，需安装 `createDrawPlugin()`；`tool` 为 `{ type: 'rect' \| 'line' \| 'shape', geometry?, aspect?, style? }` |
| `flipSelection(direction)` | `horizontal` / `vertical`；单选原地翻转，多选整体镜像 |
| `setSelectionStyle(patch)` | `fill` / `stroke` / `strokeWidth` / `strokeDash`（描边宽度的倍数）/ `strokeCap` / `strokeJoin` / `startMarker` / `endMarker` / `cornerRadius` / `shadow`；后者与 `strokeDash` 传 `null` 移除 |
| `addText(props)` | 添加文字；`height` 由排版自动计算 |
| `setTextStyle(patch)` | `fill` / `stroke` / `strokeWidth`（描边粗细，只设粗细时自动补黑色）/ `fontFamily` / `fontSize` / `fontWeight` / `fontStyle` / `underline` / `linethrough`：编辑中选中部分文字时只改选中部分，否则修改全部选中的文字元素并清除同名局部样式。`textAlign` / `lineHeight`（倍数）/ `charSpacing`（千分之一字号）/ `splitByGrapheme`（自动换行）始终整体生效。描边先画、填充后画且圆角连接（渲染器固定），`strokeWidth` 为文档像素，缩放文字时不折算、保持不变；投影（`shadow`）与所有元素共用，经 `setSelectionStyle` 设置 |
| `toggleTextStyle(name)` | `bold` / `italic` / `underline` / `linethrough` |
| `startTextEditing(id?)` / `stopTextEditing()` | 进入或结束文字编辑，缺省为当前选中的文字 |
| `getFonts()` | 可选字体列表（文档内 → 字体目录 → 来源未知），`source` 标明来源 |
| `addFont(font)` / `removeFont(fontFamily)` | 增加或替换文档字体；仍有文字使用时不删除并返回 `false` |
| `loadFont(fontFamily)` | 提前加载字体（用于列表预览），失败时 reject |
| `getZoomRange()` | 返回当前可缩放范围 `{ min, max }` |
| `panViewport(dx, dy)` | 平移视口；页面完整可见时不移动并返回 `false` |
| `updatePage({ background })` | 页面背景，接受 `Paint`：纯色字符串（含 `rgba`/`transparent`）或渐变对象 `{ type: 'linear' \| 'radial', angle?, stops }`（角度 0 = 左→右）；矩形/描边填充同理 |

默认快捷键（`mod` = ⌘ 或 Ctrl；焦点在文字输入控件内、正在裁剪图片或拖拽绘制时不响应；编辑画布文字时只响应撤销、重做与文字样式）：

| 快捷键 | 行为 |
| --- | --- |
| `mod+A` / `Esc` | 全选 / 取消选中 |
| `mod+Z` / `mod+Shift+Z`、`Ctrl+Y` | 撤销 / 重做 |
| `mod+G` / `mod+Shift+G` | 组合 / 解组 |
| `mod+D` | 复制 |
| `mod+B` / `mod+I` / `mod+U` / `mod+Shift+X` | 粗体 / 斜体 / 下划线 / 删除线 |
| `Enter` / `Esc` | 编辑选中的文字 / 结束编辑 |
| `Delete` / `Backspace` | 删除 |
| 方向键 / `Shift` + 方向键 | 移动 2px / 15px |
| `mod` + 滚轮 | 缩放；页面超出可视区域时，直接滚轮为平移 |

文字工具栏读取当前样式：

```ts
const editing = state.session.overlay?.textEditing;            // { elementId, start, end } 或空
const { style, mixed } = getTextStyle(el, editing?.elementId === el.id ? editing : null);
// mixed 列出取值不一致的属性，可显示为“混合”
```

工具栏按钮应在 `mousedown` 时阻止默认行为，避免输入框失去焦点。

字体目录：

```ts
createEditor({
  renderer,
  defaultPlugins: {
    fonts: {
      catalog: [
        { fontFamily: 'ZCOOL KuaiLe', name: '站酷快乐体', url: 'https://cdn.example.com/kuaile.woff2' },
        { fontFamily: 'Oswald', styles: [{ src: 'url("https://…/400.woff2")' }, { src: 'url("https://…/700.woff2")', fontWeight: 'bold' }] },
      ],
    },
  },
});
editor.commands.setTextStyle({ fontFamily: 'Oswald' });
editor.on('font:error', ({ fontFamily }) => {});
```

文字用到目录中的字体时，字体地址自动写入文档的 `fonts`，导出的 JSON 可独立还原。字体用到时才下载，完成后自动重新排版且不进入历史。字体服务器需允许跨域（CORS）。用户上传的字体请先传到服务器，再以地址调用 `addFont`；不要写入 base64，否则每次修改都会复制整个字体。

自定义快捷键：

```ts
createEditor({
  defaultPlugins: {
    hotkeys: {
      bindings: {
        'mod+shift+l': ctx => ctx.executeCommand?.('lockSelection'), // 新增
        'mod+d': false, // 禁用默认
      },
    },
  },
});
```

> 若只引入 `@ydesign/core/headless`（如服务端处理、纯数据测试或自研渲染器），构建产物与类型声明**零 `fabric` 依赖**。

### 方式二：旧版兼容入口（`Editor + Handlers`）

```ts
import { Editor, defaultEditorConfig } from '@ydesign/core';

const container = document.getElementById('editor')!;

const editor = new Editor({
  ...defaultEditorConfig,
  id: 'my-editor',
  size: { width: 1200, height: 900 },
  workareaConfig: { width: 750, height: 1250, background: '#ffffff' },
}, container);

await editor.objectsHandler.add({
  type: 'textbox',
  text: '双击编辑',
  fontSize: 48,
  left: 100,
  top: 100,
});

editor.historyHandler.init();
```

## 目录结构（`src/`）

当前包内并行包含 **v2 新内核层** 与 **v1 兼容层**：

| 目录 / 文件 | 所属层 | 职责 |
| --- | --- | --- |
| `headless.ts` | v2 内核 | `@ydesign/core/headless` 入口（`createEditor`），**零 `fabric` 依赖** |
| `models/` | v2 内核 | 无引擎依赖的版本化文档 Schema（`schema.ts`）与旧格式双向转换（`legacy-converter.ts`）。元素可选 `skewX` / `skewY`（度）；非等比缩放的组合解组后，旋转子元素靠斜切保持画面 |
| `store/` | v2 内核 | 实例级快照与选择器订阅（`EditorStore`），分离 `document` / `session` / `preview` / `history` |
| `events/` | v2 内核 | 类型安全事件总线（`TypedEventEmitter`） |
| `plugin/` | v2 内核 | 插件运行时（`definePlugin`、`PluginManager`：依赖排序、循环/冲突检测、逆序卸载） |
| `plugins/` | v2 内核 | 内置插件实现（通用插件：`history` / `editing` / `viewport` / `guides` / `hotkeys` / `transform`；专用插件：`fabric-effects`） |
| `renderer/` | v2 内核 | 渲染器协议（`types.ts`）与内置默认实现（`fabric/fabric-renderer.ts`，仅由根入口导出） |
| `document/` | 通用基础 | 旧多页/单页 JSON 解析与历史快照辅助函数 |
| `fonts/` | 通用基础 | 字体加载与 JSON 字体提取 |
| `handlers/` | v1 兼容 | 旧版 19 个与 Fabric 强绑定的功能 Handler（挂载在 `Editor` 实例上） |
| `editor.ts` / `canvas.ts` / `state.ts` / `event-manager.ts` | v1 兼容 | 旧版 `Editor` 入口与 Fabric 画布包装 |
| `common/` / `utils/` | 通用基础 | 公共类型、常量、ID 生成、解析器与工具函数 |

## 插件拆分与 `Handler` 的关系

- **`plugins/` 如何拆分**：按**是否依赖特定渲染引擎**分为两类：
  1. **通用插件**（不声明 `renderer`，可在任意 `Renderer` 与无头环境下运行）：`history.ts`（统一多页撤销/重做）、`editing.ts`（组合/解组、锁定、图层排序、对齐/分布、复制、透明度、多页）、`viewport.ts`（缩放与适合屏幕）、`guides.ts`（标尺/参考线/吸附覆盖层）、`transform.ts`（单选/多选绕中心旋转几何计算与选区角度选择器）。
  2. **引擎专用插件**（声明 `renderer: 'fabric'`，仅在对应渲染器下安装）：`fabric-effects.ts`（图片裁剪、滤镜、描边参数写入）。
- **`editor.ts` 里的 19 个 `Handler` 算不算插件？**
  - **算**：从架构定位看，它们就是给 Fabric.js 扩展的功能插件。现已在 `packages/core/src/plugins/fabric/handlers.ts` 中将全部 19 个 Handler 封装为标准的 `renderer: 'fabric'` 插件（支持按需单独引入 `createRulerPlugin` / `createGuidelinesPlugin` / `createImageStrokePlugin` / `createInpaintPlugin` 等，或通过 `createFabricHandlerPlugins({ ruler: false, ... })` 一键按项开关），注册即生效、销毁即自动卸载。
  - 运行 `pnpm dev:v2` 可启动完全独立的 `apps/demo-v2`，直观体验 v2 内核、动态插件开关、多页与实例级换肤。

更多示例见 [架构与迁移文档](../../docs/architecture/README.md)。

## 内置 Handlers

挂载在 `editor` 实例上，按职责划分：

### 画布与视图

| Handler | 访问路径 | 能力 |
| --- | --- | --- |
| `WorkareaHandler` | `editor.workareaHandler` | 工作区（设计画板）的尺寸、背景与适配 |
| `ZoomHandler` | `editor.zoomHandler` | 缩放、平移、`scaleToFit` |
| `ResizeHandler` | `editor.resizeHandler` | 容器尺寸变化时的画布同步 |
| `RulerHandler` | `editor.rulerHandler` | 标尺刻度 + 拖拽参考线交互 |
| `GuidelinesHandler` | `editor.guidelinesHandler` | 智能对齐参考线（两阶段：显示 → 吸附） |

### 元素操作

| Handler | 访问路径 | 能力 |
| --- | --- | --- |
| `ObjectsHandler` | `editor.objectsHandler` | 增删改、克隆、查找、选中、坐标快照 |
| `LayerHandler` | `editor.layerHandler` | 上下移、置顶 / 置底 |
| `AlignmentHandler` | `editor.alignmentHandler` | 对齐与等距分布 |
| `LockHandler` | `editor.lockHandler` | 锁定 / 解锁 |
| `CustomHandler` | `editor.customHandler` | 提供个性化序列化属性扩展 |

### 媒资能力

| Handler | 访问路径 | 能力 |
| --- | --- | --- |
| `ImageCropHandler` | `editor.imageCropHandler` | 图片裁剪（自定义控件） |
| `ImageStrokeHandler` | `editor.imageStrokeHandler` | 图片描边（外 / 内 / 虚线） |
| `ImageFiltersHandler` | `editor.imageFiltersHandler` | 滤镜（亮度、对比度、模糊等） |
| `InpaintHandler` | `editor.inpaintHandler` | AI 消除笔（涂抹 / 框选 / 圈选 + 撤销重做） |

### 输入与渲染

| Handler | 访问路径 | 能力 |
| --- | --- | --- |
| `EventHandler` | `editor.eventHandler` | 鼠标 / 键盘事件桥接 |
| `HotkeyHandler` | `editor.hotkeyHandler` | 快捷键（自动适配 ⌘ / Ctrl） |
| `HistoryHandler` | `editor.historyHandler` | 撤销 / 重做栈 |
| `RendererHandler` | `editor.rendererHandler` | `toDataURL` / `toBlob` 导出 |
| `SceneHandler` | `editor.sceneHandler` | 模板 JSON 导入导出 |

> 所有 Handler 继承自 `Base`，可通过 `props.{canvas, config, editor, state}` 访问共享上下文。

## 主要导出

```ts
// 核心类
export { Editor } from '@ydesign/core';

// 类型
export type {
  EditorConfig,
  EditorState,
  HandlersOptions,
  FabricCanvas,
  ILayer,
  ILayerOptions,
  ITemplate,
  ShadowOptions,
  Dimension,
} from '@ydesign/core';

// 常量与工具
export {
  defaultEditorConfig,
  PROPERTIES_TO_INCLUDE,
  generateObjectId,
  parser,
} from '@ydesign/core';

// Handler 选项类型
export type {
  HotkeyBinding,
  ImageStrokeOptions,
  InpaintMode,
  RulerHandlerOptions,
} from '@ydesign/core';

// Fabric 重导出（避免业务层重复安装 fabric）
export {
  Canvas, FabricObject, Group, ActiveSelection,
  FabricImage, Textbox, FabricText, Rect, IText, BlurFilter, XY,
} from '@ydesign/core';
```

## 与 `@ydesign/react-editor` 的关系

```
┌─────────────────────────────────────┐
│      @ydesign/react-editor          │ ← UI 层（侧栏 / 工具栏 / 顶栏 / Workspace）
├─────────────────────────────────────┤
│      @ydesign/core (本包)            │ ← 画布逻辑层（Editor + Handlers）
├─────────────────────────────────────┤
│         fabric.js                   │ ← 渲染层
└─────────────────────────────────────┘
```

- 标准集成场景下**只需安装** `@ydesign/react-editor`，本包会作为传递依赖自动安装
- 业务代码直接 `import from '@ydesign/core'` 时（如自定义 Handler、`ITemplate` 类型），需在 pnpm 严格模式下手动添加：`pnpm add @ydesign/core`

## v2 Headless Core & 可插拔插件速览

除旧版 `Editor` 外，本包已提供无框架依赖的 v2 内核与可插拔插件体系：

- **纯 Headless 入口（零 `fabric` 静态依赖）**：`import { createEditor, definePlugin, createHotkeysPlugin } from '@ydesign/core/headless'`
- **默认 Fabric 渲染与插件**：`import { FabricRenderer, createWorkareaPlugin, createRulerPlugin, createGuidelinesPlugin, createImageStrokePlugin, createImageFiltersPlugin, createCustomPlugin, defineFabricPlugin } from '@ydesign/core'`。`createCustomPlugin` 负责选框主题、Shift 旋转吸附，以及悬停未选中元素时的外框高亮。
- **全视口 `workarea` 模式**：注册 `createWorkareaPlugin({ workareaConfig: { width, height, background } })` 并让 `FabricRenderer` 铺满外层工作区容器，即可获得外缘标尺 + 居中画板 + 画板外拖拽框选体验。
- **独立 v2 验证示例**：根目录运行 `pnpm dev:v2`（`apps/demo-v2`，端口 `5175`）即可交互体验插件开关、快捷键、图片描边/滤镜、多页与实例主题。

## 文档与示例

- 📖 [Ydesign 完整文档](https://ydesign.com/docs)
- 🧩 [API 参考](https://ydesign.com/docs/api)
- 📰 [更新日志](./CHANGELOG.md) · [汇总日志](https://ydesign.com/changelog)
- 💡 [问题反馈](https://github.com/liaojunhao/react-fabric-editor/issues)

## License

[MIT](./LICENSE) © junhaoliao
