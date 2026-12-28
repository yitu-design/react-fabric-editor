# @ydesign/react-editor

https://ydesign.com/

基于 React 的 **Canva 类网页设计编辑器 UI 库**。文档、历史、命令和画布渲染由 [`@ydesign/core`](../core/README.md) 负责，本包提供侧边栏、工具栏、工作区、页条等编辑器界面，以及把它们串起来的 `store`。

顶栏、云端保存、上传、PSD 导入、证件照和消除笔面板不在本包内，参考 [`apps/demo`](../../apps/demo) 自行接入，或用脚手架生成项目：

```bash
npm create ydesign@latest my-editor -- --template react-editor-ts
```

## 目录

- [安装](#安装)
- [快速开始](#快速开始)
- [架构概览](#架构概览)
- [Store](#store)
- [读取状态：Hooks](#读取状态hooks)
- [修改设计：命令](#修改设计命令)
- [自动保存](#自动保存)
- [侧边栏](#侧边栏)
- [工具栏](#工具栏)
- [字体](#字体)
- [主题](#主题)
- [多语言与形状库](#多语言与形状库)
- [子路径导入](#子路径导入)
- [构建产物](#构建产物)
- [依赖说明](#依赖说明)
- [从 0.8.x 迁移](#从-08x-迁移)
- [License](#license)

## 安装

```bash
npm install @ydesign/react-editor react react-dom mobx mobx-react-lite styled-components
```

在入口引入样式：

```ts
import '@ydesign/react-editor/ui.css';
```

## 快速开始

### 组件拼装（推荐）

```tsx
import { createRoot } from 'react-dom/client';
import { DesignEditorContainer, SidePanelWrap, WorkspaceWrap } from '@ydesign/react-editor';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import { PagesTimeline } from '@ydesign/react-editor/pages-timeline';
import { createStore } from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/ui.css';

const store = createStore({ key: 'YOUR_LICENSE_KEY', width: 1080, height: 1080 });

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <DesignEditorContainer>
        <SidePanelWrap>
          <SidePanel store={store} />
        </SidePanelWrap>
        <WorkspaceWrap>
          <Toolbar store={store} downloadButtonEnabled />
          <Workspace store={store} />
          <ZoomButtons store={store} />
          <RulerButton store={store} />
          <PagesTimeline store={store} />
        </WorkspaceWrap>
      </DesignEditorContainer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
```

`createStore()` 已经带一张空白页。只需要一页时不要再调用 `store.addPage()`，否则会得到两页。

`DesignEditorContainer` 在桌面端横向排列，在移动端纵向排列。`WorkspaceWrap` 是工具栏、画布和浮动控件的定位容器。

### 一键挂载

```ts
import { createDesignEditorApp } from '@ydesign/react-editor';
import '@ydesign/react-editor/ui.css';

const { store, root } = createDesignEditorApp({
  container: document.getElementById('root')!,
  key: 'YOUR_LICENSE_KEY',
  sections: ['text', 'photos', 'shapes', 'upload', 'background', 'layers'],
});
```

包含侧边栏、工具栏、画布、缩放、页条和 PNG 下载按钮。

### CDN / UMD

```html
<link rel="stylesheet" href="./style.css" />
<script src="./react-editor.bundle.js"></script>
<script>
  const { store } = window.YDesignEditor.createDesignEditorApp({
    container: document.getElementById('app'),
    key: 'YOUR_LICENSE_KEY',
  });
</script>
```

## 架构概览

| 部分 | 持有什么 | 怎么读 | 怎么改 |
| --- | --- | --- | --- |
| `store.editor`（core） | 文档、当前页、选区、视口、历史 | Hooks | `store.editor.commands` |
| `store`（MobX） | 当前打开的侧栏 | `observer` | `store.openSidePanel()` |
| 宿主应用 | 保存状态、登录、上传等业务状态 | 自行决定 | 自行决定 |

组件只读快照、只发命令，不直接访问 Fabric 对象。设计原因和数据流见 [React Editor UI 架构](../../docs/architecture/react-editor-ui.md)。

## Store

### createStore

```ts
const store = createStore({
  key: 'YOUR_LICENSE_KEY',
  width: 1080,
  height: 1080,
  background: '#ffffff',
});
```

| 选项 | 说明 |
| --- | --- |
| `key` | License Key |
| `width` / `height` / `background` | 初始空白页的尺寸和背景 |
| `document` | 用已有的 v2 文档初始化。不产生历史，也不触发 `change` |
| `fonts` | 该实例专用的字体目录。不传时跟随公共目录 `globalFonts` |
| `plugins` | 追加的 core 插件 |
| `showCredit` | 是否在画布右上角显示 YDesign 链接 |

编辑器实例在 `createStore()` 时就已创建，不必等 `Workspace` 挂载即可读写文档。依赖画布的操作（导出图片、裁剪、消除笔）需要先挂载 `Workspace`。

### 方法

| 方法 | 说明 |
| --- | --- |
| `addPage(options?)` | 在末尾加一页并切换过去，返回页 ID。尺寸默认沿用当前页 |
| `clonePage(pageId?)` | 复制页面，插在原页之后并切换过去 |
| `setActivePage(id)` / `deletePage(id)` | 切页、删页 |
| `setSize({ width, height, unit?, dpi? })` | 修改当前页尺寸，单位为像素，限制在 100～8000 |
| `setUnit({ unit, dpi })` | 修改整份文档的显示单位和 DPI |
| `setBackgroundColor(paint)` | 修改当前页背景，支持纯色和渐变 |
| `addImage({ src, ... })` | 添加图片并选中。省略尺寸时读取原图，按页面等比缩小并居中 |
| `undo()` / `redo()` | 撤销、重做 |
| `toJSON()` / `loadJSON(json)` | 导出、载入整份多页文档 |
| `toDataURL({ pageId?, mimeType?, pixelRatio?, quality?, signal? })` | 导出一页为图片 |
| `on('change', listener)` | 监听设计内容变化，返回取消函数 |
| `openSidePanel(name)` | 打开侧栏，传 `''` 关闭 |
| `destroy()` | 销毁编辑器 |

### 即时读取

`store.pages`、`activePage`、`activePageId`、`width`、`height`、`unit`、`dpi`、`fonts`、`scale`、`selectedElements` 读取当前快照，适合事件处理函数和业务代码。

> 这些字段不是 MobX 状态，在 `observer` 组件里读取**不会**触发重渲染。渲染时用下面的 Hooks。

### 载入与导出

```ts
store.loadJSON(designJson); // v2 文档，无效时抛错

const json = store.toJSON();
const dataURL = await store.toDataURL({ mimeType: 'image/jpeg', pixelRatio: 2, quality: 0.9 });

// 需要 Blob 或 SVG 时直接使用命令
const blob = await store.editor.commands.exportImage({ format: 'png', multiplier: 2 });
const svg = await store.editor.commands.exportSVG();
```

存储格式的 `schemaVersion` 主版本为 2，字段见 [文档数据格式](../../docs/architecture/document-schema.md)。

## 读取状态：Hooks

从 `@ydesign/react-editor/hooks` 引入。直接传入 `store`，不需要写 Provider：

```tsx
import { useHistory, usePages, useSelection } from '@ydesign/react-editor/hooks';

function Status({ store }: { store: StoreType }) {
  const { elements } = useSelection(store);
  const { pages } = usePages(store);
  const { canUndo, undo } = useHistory(store);

  return (
    <button disabled={!canUndo} onClick={undo}>
      撤销（{pages.length} 页，选中 {elements.length} 个）
    </button>
  );
}
```

| Hook | 返回 |
| --- | --- |
| `useSelection(store)` | 选中的元素、ID、选区角度和 `select` |
| `useLeafSelection(store)` | 选中的元素，组展开到最内层子元素 |
| `usePreviewSelection(store)` | 选中的元素，拖拽时带实时几何。仅用于显示实时坐标或尺寸的控件 |
| `useActivePage(store)` / `useLayers(store)` | 当前页、当前页元素（自下而上） |
| `useActivePageValue(page => page.width, store)` | 当前页的某个字段，修改页内元素时不重渲染 |
| `usePages(store)` | 页面列表、当前页 ID 和页面命令 |
| `useHistory(store)` | `canUndo`、`canRedo`、`undo`、`redo` |
| `useViewport(store)` | 缩放和平移 |
| `useOverlay(store)` | 裁剪、绘制、文字编辑、标尺等临时状态 |
| `useEditorState(selector, store)` | 自定义切片，所选值不变时不重渲染 |

`useEditorState` 的 `selector` 应返回快照里已有的引用或基本类型。如果每次都返回新的数组或对象，每次状态变化都会重渲染。

只写无头界面时，可以用 `EditorProvider` 提供 `editor`，再调用不带参数的 Hooks。

## 修改设计：命令

所有对设计的修改都通过 `store.editor.commands`。命令负责检查锁定、提交变更和记录历史。

```ts
const { commands } = store.editor;

commands.addText({ id: crypto.randomUUID(), text: '标题', x: 80, y: 80, fontSize: 64 });
commands.select([elementId]);
commands.updateElement(elementId, { x: 120 });
commands.setSelectionStyle({ fill: '#2563eb' });
commands.lockSelection();
commands.zoomToFit();
```

| 类别 | 常用命令 |
| --- | --- |
| 添加 | `addText`、`addRect`、`addShape`、`addLine`、`addImage` |
| 选区 | `select`、`selectAll`、`duplicateSelection`、`deleteSelection`、`groupSelection`、`ungroupSelection` |
| 排列 | `alignSelection`、`distributeSelection`、`arrangeSelection`、`reorderElement` |
| 变换 | `moveSelection`、`rotateSelection`、`flipSelection`、`lockSelection`、`unlockSelection` |
| 样式 | `setSelectionStyle`、`setSelectionOpacity`、`setTextStyle`、`toggleTextStyle` |
| 图片 | `startImageCrop`、`finishImageCrop`、`cancelImageCrop`、`resetImageCrop`、`setImageMask`、`setImageFilter`、`removeImageFilter` |
| 消除笔 | `startInpaint`、`stopInpaint`、`setInpaintMode`、`setInpaintBrush`、`exportInpaint`、`applyInpaintResult` |
| 视口 | `setZoom`、`zoomIn`、`zoomOut`、`zoomToFit`、`zoomToActualSize` |
| 导出 | `exportJSON`、`exportImage`、`exportSVG`、`inspectExport` |

参数说明见 [`@ydesign/core` 文档](../core/README.md)。

## 自动保存

```ts
const unsubscribe = store.on('change', ({ source, revision }) => {
  scheduleSave(store.toJSON());
});
```

- 会触发：增删改元素、页面增删和排序、修改尺寸背景、撤销和重做。
- 不会触发：切页、选区、缩放、侧栏开关、`loadJSON`，以及字体加载后的自动排版。

回调不做防抖，需要由宿主合并保存请求。完整示例见 [`apps/demo/src/project.ts`](../../apps/demo/src/project.ts)。

## 侧边栏

内置面板：`templates`、`text`、`photos`、`shapes`、`upload`、`background`、`layers`、`size`。

```tsx
<SidePanel store={store} sections={['text', 'photos', 'shapes']} defaultSection="text" />
```

传名称数组时只做筛选，顺序仍按内置列表。要调整顺序或加入自己的面板，传 `Section` 对象数组：

```tsx
import { DEFAULT_SECTIONS, SectionTab, SidePanel, type Section } from '@ydesign/react-editor/side-panel';

const MySection: Section = {
  name: 'my-panel',
  Tab: props => (
    <SectionTab name="自定义" {...props}>
      <MyIcon size={20} />
    </SectionTab>
  ),
  Panel: ({ store }) => <MyPanel store={store} />,
};

<SidePanel store={store} sections={[...DEFAULT_SECTIONS, MySection]} />;
```

| 字段 | 说明 |
| --- | --- |
| `visibleInList: false` | 不显示标签，只能通过 `store.openSidePanel(name)` 打开 |
| `nonClosable: true` | 打开后不能通过标签或遮罩关闭，适合消除笔这类需要走完流程的面板 |

内置上传面板默认只在浏览器本地读取图片。要上传到服务器，传入自己的上传函数，返回图片地址：

```ts
import { setUploadFunc } from '@ydesign/react-editor/side-panel/upload-panel';

setUploadFunc(async file => (await uploadToServer(file)).url);
```

上传函数和素材列表由页面上所有编辑器共用。

## 工具栏

工具栏按选中元素的类型切换：

| 选中内容 | 注册名 | 组件 |
| --- | --- | --- |
| 文字 | `text` | `TextToolbar` |
| 图片 | `image` | `ImageToolbar` |
| 矩形、图形、线条 | `rect` / `shape` / `line` | `FigureToolbar` |
| 多种类型 | `many` | `ManyToolbar` |
| 正在裁剪 | `cropimage` | 裁剪确认 |
| 无选中 | — | `DefaultToolbar` |

### 替换公共按钮

```tsx
<Toolbar store={store} components={{ ActionControls: MyDownloadButton, Lock: () => null }} />
```

可替换 `ActionControls`、`History`、`Group`、`Angle`、`Position`、`Opacity`、`Lock`、`Duplicate`、`Remove`。隐藏时传返回 `null` 的组件，直接传 `null` 会使用默认按钮。

### 增加或替换某类工具

键名以 `Default`、`Text`、`Image` 或 `Figure` 开头的组件，会加到对应的工具栏：

```tsx
<Toolbar store={store} components={{ TextAiWrite, ImageRemoveBackground }} />
```

用已有名称可以替换内置工具，例如 `TextFontFamily`、`ImageFilters`、`FigureFill`。图形工具有 `FigureFill`、`FigureStroke`、`FigureSettings`、`FigureMarkers`（直线端点）、`FigureReplace`、`FigureParams` 和 `FigureFilters`，按元素类型显示。元素工具栏里的组件会收到 `store`、`element` 和 `elements`。选中组时，`element` 可能是组内元素，而 `updateElement` 等按 id 修改的命令只支持页面顶层元素，请改用作用于选区的命令，或在 `useSelection(store).selectionIds` 不含该 id 时隐藏工具。

### 替换整个工具栏

推荐通过 `<Toolbar toolbars={...} />` 按实例替换，不影响同页其他编辑器：

```tsx
<Toolbar store={store} toolbars={{ text: MyTextToolbar, group: MyGroupToolbar }} />
```

如需设置全局默认，也可在应用启动时调用 `registerToolbarComponent`：

```ts
import { registerToolbarComponent } from '@ydesign/react-editor/toolbar';

registerToolbarComponent('text', MyTextToolbar);
```

也可以按 `triangle`、`circle`、`star` 等具体图形注册，未注册的图形使用 `shape`。

## 字体

```ts
import { replaceGlobalFonts } from '@ydesign/react-editor/utils/fonts';

replaceGlobalFonts([{ fontFamily: 'MyFont', name: '我的字体', url: 'https://example.com/font.woff2' }]);
```

`globalFonts` 是可选字体的目录，更新后会同步到使用公共目录的编辑器。文字用到某个字体时，core 会把它写进文档的 `fonts`，所以保存的 JSON 自带字体地址。

## 主题

`@ydesign/react-editor/theme` 的 `ThemeSwitcher` 切换整个页面的明暗和主色。需要自己做切换界面时，用同一路径的 `ThemeProvider` 和 `useTheme`。

同一页面有多个编辑器，或不想改动宿主页面的 `<html>` 时，用 `EditorThemeScope` 单独设置：

```tsx
import { EditorThemeScope } from '@ydesign/react-editor/hooks';

<EditorThemeScope mode="dark" preset="violet" tokens={{ '--radius': '4px' }} style={{ height: '100vh' }}>
  {/* SidePanel、Toolbar、Workspace 等 */}
</EditorThemeScope>
```

- 范围内的内置组件、弹层和提示都使用该主题，不受整页明暗影响。未指定 `mode` 时为浅色，不跟随 `ThemeSwitcher`。
- `tokens` 覆盖 CSS 变量：`--` 开头的原样写入，其余加 `--yd-` 前缀，供自建界面使用。
- 自己写的弹层如果挂在 `body` 下，把 `useThemeScopeAttributes()` 的返回值展开到弹层根节点即可继承主题。
- 画在 canvas 上的内容用不了 CSS 变量，可用 `useResolvedThemeMode()` 取得当前生效的 `'light'` 或 `'dark'`，再自行配色。内置标尺就是这样适配的。
- 不支持嵌套。

## 多语言与形状库

```ts
import { PathLineLibs, PathShapeLibs, setTranslations } from '@ydesign/react-editor/config';
import { translate } from '@ydesign/react-editor/utils/l10n';

setTranslations(zh, { validate: true });
translate('sidePanel.text');
```

`PathShapeLibs` 用于形状面板、替换形状和图片蒙版。每一项默认按 `viewBox` + `path` 处理；填写 `geometry`（如 `{ kind: 'star', points: 5, innerRatio: 0.45 }`）后，插入的图形可以继续调整边数或角数。分组标题取 `labelKey` 的翻译，没有时显示 `name`。

语言包示例见 [`apps/demo/src/translations`](../../apps/demo/src/translations)。

## 子路径导入

| 路径 | 内容 |
| --- | --- |
| `@ydesign/react-editor` | 布局容器、`DesignEditorApp`、`createDesignEditorApp` |
| `/model/store` | `createStore`、`StoreType` |
| `/hooks` | 状态 Hooks、`EditorCanvas`、`EditorThemeScope` |
| `/canvas/workspace` | `Workspace` |
| `/side-panel`、`/toolbar`、`/pages-timeline` | 界面组件 |
| `/toolbar/zoom-buttons`、`/toolbar/ruler-button` | 缩放和标尺按钮 |
| `/side-panel/upload-panel` | 上传函数与上传素材 |
| `/components/ui/*` | 基础控件，如 `button`、`dialog`、`color-picker` |
| `/utils/fonts`、`/utils/l10n`、`/utils/unit` | 字体、多语言和单位换算 |
| `/theme`、`/config` | 主题、多语言与形状库 |
| `/ui.css` | 样式 |
| `/bundle` | UMD 单文件 |

入口逐个列出，完整列表见 [`package.json`](./package.json) 的 `exports`。不在其中的文件是内部实现，不能导入。

## 构建产物

`pnpm build` 产出：

- `dist/**/*.js`：多入口 ESM。Peer 依赖和 `@ydesign/core` 不打包进来。
- `dist/react-editor.bundle.js`：UMD 单文件，包含全部依赖，全局变量为 `YDesignEditor`。
- `dist/style.css`：样式。

## 依赖说明

宿主需要安装 `react`、`react-dom`、`mobx`、`mobx-react-lite`、`styled-components`。它们是 peer 依赖，因为 React 和 MobX 在页面上只能有一份，否则 Hooks 和响应式更新会失效。

`@ydesign/core` 会自动安装。业务代码直接引用它时（例如 `importDocument` 或类型），在 pnpm 等严格模式下需要自己声明：

```bash
pnpm add @ydesign/core
```

## 从 0.8.x 迁移

这次是不兼容升级，没有保留旧接口。

| 旧写法 | 新写法 |
| --- | --- |
| `mobx-state-tree` 依赖 | 删除 |
| `store.selectedElements` 返回 Fabric 对象 | 返回文档元素；渲染用 `useSelection(store)` |
| `@ydesign/react-editor/canvas-view` | `@ydesign/react-editor/hooks` |
| `@ydesign/react-editor/style.css` | `@ydesign/react-editor/ui.css` |
| `@ydesign/react-editor/pages` | `@ydesign/react-editor/pages-timeline` |
| `createDemoApp` | `createDesignEditorApp` |
| 从 `/model/store` 导入字体函数 | 从 `/utils/fonts` 导入 |
| `store.addElement(json)` | `commands.addText` / `addShape` / `addImage` 等 |
| `store.set(patch)` | `commands.setSelectionStyle` / `updateElement` |
| `store.selectElements(ids)` | `commands.select(ids)` |
| `store.deleteElements(ids)` / `store.clone()` | `commands.deleteSelection()` / `duplicateSelection()` |
| `store.setScale(n)`、`zoomHandler` | `commands.setZoom(n)` |
| `historyHandler.undo()` | `store.undo()` |
| `store.toBlob()` | `commands.exportImage()` |
| `store.saveAsImage()` | `store.toDataURL()` 后自行下载 |
| `store.toDocumentJSON()` / `toDraftJSON()` | `store.toJSON()`，始终为整份多页文档 |
| `store.addFont(font)` | `addGlobalFont(font)` 或 `commands.addFont(font)` |
| `registerToolbarComponent('textbox', …)` | 类型名改为 `text`，旧名不再支持 |

表中的 `commands` 指 `store.editor.commands`。**旧版 Fabric JSON 不能直接载入**，升级前请先处理已保存的设计稿。

## License

1. 非商业产品与本地开发可免费使用。
2. 商业使用需购买授权：https://ydesign.com/
3. 请遵守版权协议。

详见 [LICENSE](./LICENSE)。
