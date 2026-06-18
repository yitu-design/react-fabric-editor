# @ydesign/core

> 画布渲染核心 —— 基于 [Fabric.js v6](https://fabricjs.com/) 封装，**零 UI 框架依赖**，给上层 React / Vue 编辑器提供统一的画布与对象操作能力。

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

更多示例见 [Ydesign 文档](https://ydesign.com/docs)。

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

## 文档与示例

- 📖 [Ydesign 完整文档](https://ydesign.com/docs)
- 🧩 [API 参考](https://ydesign.com/docs/api)
- 📰 [更新日志](./CHANGELOG.md) · [汇总日志](https://ydesign.com/changelog)
- 💡 [问题反馈](https://github.com/liaojunhao/react-fabric-editor/issues)

## License

[MIT](./LICENSE) © junhaoliao
