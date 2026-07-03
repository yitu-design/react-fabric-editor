# @ydesign/react-editor

https://ydesign.com/

基于 React 的 **Canva 类网页设计编辑器 UI 库**。画布渲染与对象操作由 [`@ydesign/core`](https://github.com/liaojunhao/react-fabric-editor) 负责，本包提供顶栏、侧边栏、工具栏、画布工作区等完整 UI，以及 MobX 状态层（`store`）与业务层（`project`）。

完整集成示例见仓库内 [`apps/demo`](../../apps/demo)；也可通过脚手架一键生成：

```bash
npm create ydesign@latest my-editor -- --template react-editor-ts
```

---

## 目录

- [架构概览](#架构概览)
- [安装](#安装)
- [三种接入方式](#三种接入方式)
- [UI 布局规范](#ui-布局规范)
- [核心概念](#核心概念)
- [Store API](#store-api)
- [侧边栏（SidePanel）](#侧边栏sidepanel)
- [工具栏（Toolbar）](#工具栏toolbar)
- [顶栏与云端保存（Project）](#顶栏与云端保存project)
- [配置与扩展](#配置与扩展)
- [子路径导入](#子路径导入)
- [构建产物](#构建产物)
- [依赖说明](#依赖说明)
- [License](#license)

---

## 架构概览

```
┌─────────────────────────────────────────────────────────────┐
│  Topbar（可选）          文件菜单 / 标题 / 保存状态 / 下载   │
├──────────┬──────────────────────────────────────────────────┤
│ SidePanel│  Toolbar        撤销重做 / 元素工具 / 公共操作    │
│ （可选）  ├──────────────────────────────────────────────────┤
│ 模板     │                                                  │
│ 文本     │  Workspace          Fabric 画布（@ydesign/core）  │
│ 图片     │                                                  │
│ 形状 …   ├──────────────────────────────────────────────────┤
│          │  ZoomButtons / RulerButton（可选）                │
└──────────┴──────────────────────────────────────────────────┘
```

**数据流：**

| 层级 | 职责 |
| --- | --- |
| `store`（MobX-State-Tree） | UI 状态：选中元素、缩放、侧边栏、背景色、图层顺序等；代理调用 `store.editor` 上的 Handler |
| `store.editor`（`@ydesign/core` Editor） | 画布实例：对象增删改、历史记录、渲染导出、裁剪、滤镜等 |
| `project`（可选） | 业务层：自动保存、远程加载、字体同步、URL 路由 |

所有 UI 组件通过 `store: StoreType` 接入，**不要**在业务代码中直接操作 DOM 画布。

---

## 安装

```bash
npm install @ydesign/react-editor
```

**必须**同时安装 peer 依赖，并在入口引入样式：

```ts
import '@ydesign/react-editor/style.css';
```

peer 依赖：`react`、`react-dom`、`antd`、`mobx`、`mobx-react-lite`、`mobx-state-tree`、`styled-components`。详见 [依赖说明](#依赖说明)。

---

## 三种接入方式

### 1. 一键挂载（最快）

适合演示、内嵌页、不需要顶栏/云端能力的场景。

```ts
import { createDesignEditorApp } from '@ydesign/react-editor';
import '@ydesign/react-editor/style.css';

const { store, root } = createDesignEditorApp({
  container: document.getElementById('root')!,
  key: 'YOUR_LICENSE_KEY', // https://ydesign.com/cabinet/
  // 可选：只显示部分侧边栏
  sections: ['text', 'photos', 'shapes', 'upload', 'background', 'layers'],
});

// createDemoApp 是 createDesignEditorApp 的别名
```

内置布局：侧边栏 + 工具栏 + 画布 + 缩放按钮 + 下载按钮。

### 2. 组件拼装（推荐，可完全定制）

按需组合导出组件，参考 [`apps/demo/src/App.tsx`](../../apps/demo/src/App.tsx)：

```tsx
import {
  DesignEditorContainer,
  SidePanelWrap,
  WorkspaceWrap,
} from '@ydesign/react-editor';
import { Topbar } from '@ydesign/react-editor/topbar';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';
import { RulerButton } from '@ydesign/react-editor/toolbar/ruler-button';
import createStore from '@ydesign/react-editor/model/store';
import { createProject, ProjectContext } from '@ydesign/react-editor/project';
import '@ydesign/react-editor/style.css';

const store = createStore({ key: 'YOUR_LICENSE_KEY' });
const project = createProject({ store });

createRoot(document.getElementById('root')!).render(
  <ProjectContext.Provider value={project}>
    <ConfigProvider theme={{ /* antd 主题 */ }}>
      <Topbar store={store} />
      <DesignEditorContainer>
        <SidePanelWrap>
          <SidePanel store={store} defaultSection="templates" />
        </SidePanelWrap>
        <WorkspaceWrap>
          <Toolbar store={store} />
          <Workspace store={store} />
          <ZoomButtons store={store} />
          <RulerButton store={store} />
        </WorkspaceWrap>
      </DesignEditorContainer>
    </ConfigProvider>
  </ProjectContext.Provider>
);
```

### 3. CDN / UMD（无打包器）

```html
<link rel="stylesheet" href="./style.css" />
<script src="./react-editor.bundle.js"></script>
<script>
  const { createDemoApp } = window.YDesignEditor;
  const { store } = createDemoApp({
    container: document.getElementById('app'),
    key: 'YOUR_LICENSE_KEY',
  });
</script>
```

导入路径：`@ydesign/react-editor/bundle`，全局变量 `window.YDesignEditor`。

---

## UI 布局规范

### 布局容器

| 组件 | 说明 |
| --- | --- |
| `DesignEditorContainer` | 根 flex 容器，桌面端横向、移动端纵向 |
| `SidePanelWrap` | 侧边栏外层，控制宽度/移动端底部 Tab |
| `WorkspaceWrap` | 工作区外层，纵向排列工具栏 + 画布 + 浮动控件 |

### 推荐组合

| 场景 | 组件 |
| --- | --- |
| **完整设计编辑器** | Topbar + SidePanel + Toolbar + Workspace + ZoomButtons + RulerButton |
| **最小编辑器** | Toolbar + Workspace + ZoomButtons（无侧边栏、无顶栏） |
| **图片编辑器** | 精简 SidePanel（`upload` / `photos`）+ ImageToolbar 相关能力 |

根节点建议占满视口：

```tsx
<div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column' }}>
  <Topbar store={store} />
  <div style={{ height: 'calc(100% - 55px)', flex: 1 }}>
    <DesignEditorContainer>...</DesignEditorContainer>
  </div>
</div>
```

### Ant Design 包裹

UI 组件内部使用 antd，**建议在根节点包裹 `ConfigProvider`**（主题色、暗色模式等）。demo 中通过 `prefers-color-scheme` 切换 `theme.darkAlgorithm`。

---

## 核心概念

### createStore

创建编辑器状态实例，**整个应用只应有一个 store**。

```ts
import createStore from '@ydesign/react-editor/model/store';

const store = createStore({
  key: 'YOUR_LICENSE_KEY',       // 必填，License Key
  token: 'YOUR_JWT_TOKEN',       // 可选，云端 API 鉴权
  workspaceId: 'YOUR_WORKSPACE', // 可选，工作区 ID
});
```

`Workspace` 挂载后会自动创建 `@ydesign/core` 的 `Editor` 实例并写入 `store.editor`。

### 选中元素

```ts
// 设置选中（传元素 id 数组）
store.selectElements(['element-id-1']);

// 读取当前选中实例
store.selectedElements   // FabricObject[]
store.selectedShapes     // 递归展开 group 后的子元素
store.selectedElementsIds
```

### 初始化空白画布

`Workspace` 挂载后 `store.editor` 才可用，初始化逻辑放在 `useEffect` 中：

```ts
useEffect(() => {
  store.setSize({ width: 1080, height: 1080 });
  store.setUnit({ unit: 'px', dpi: 72 });
  store.setBackgroundColor('#ffffff', false);
  // 初始化历史记录（跳过首次 change 监听前的脏状态）
  store.editor?.objectsHandler.updateContextObjects();
  store.editor?.historyHandler.init();
}, []);
```

### 加载 / 导出

```ts
// 从 JSON 模板加载
await store.loadJSON(templateData);

// 导出
const json = store.toJSON();
const blob = await store.toBlob({ multiplier: 2, format: 'png' });
await store.saveAsImage({ multiplier: 1, format: 'jpeg', fileName: 'design' });
```

---

## Store API

### 画布与工作区

| 方法 | 说明 |
| --- | --- |
| `setSize({ width, height })` | 设置画板尺寸（px） |
| `setUnit({ unit, dpi })` | 设置显示单位（`px` / `mm` / `cm` / `in`） |
| `setBackgroundColor(color, isHistory?)` | 设置背景色，支持渐变对象 |
| `setScale(scale)` | 设置画布缩放比例 |

### 元素操作

| 方法 | 说明 |
| --- | --- |
| `addElement(json, isHistory?, autoSelect?)` | 添加元素（textbox / image / path / rect …） |
| `set(options, element?)` | 修改元素属性 |
| `deleteElements(ids)` | 删除元素 |
| `clone()` | 复制选中元素 |
| `selectElements(ids)` | 设置选中 |

添加元素示例：

```ts
await store.addElement({
  type: 'textbox',
  text: '双击编辑文字',
  fontFamily: 'Roboto',
  fontSize: 44,
  left: 100,
  top: 100,
  width: 400,
});

await store.addElement({
  type: 'image',
  src: 'https://example.com/photo.jpg',
  left: 0,
  top: 0,
  width: 800,
  height: 600,
});
```

### 图层

| 方法 | 说明 |
| --- | --- |
| `moveElementsUp(ids)` / `moveElementsDown(ids)` | 上移 / 下移一层 |
| `moveElementsTop(ids)` / `moveElementsBottom(ids)` | 置顶 / 置底 |
| `canMoveElementsUp(ids)` 等 | 判断是否可移动 |

### UI 状态

| 属性 / 方法 | 说明 |
| --- | --- |
| `openedSidePanel` | 当前打开的侧边栏名称 |
| `openSidePanel(name)` | 打开/切换侧边栏（传 `''` 关闭） |
| `scale` / `scaleToFit` | 缩放相关 |
| `rulesVisible` | 标尺是否可见 |
| `on('change', callback)` | 监听 `objects` 数据变化（用于自动保存） |

### 字体

Store 提供 `addFont` / `removeFont` / `loadFont`；字体库（`globalFonts`）、CSS 注入、加载检测等底层实现在 `@ydesign/editor-store`。

**完整架构说明**（两套列表、loadJSON 交集、注入策略、UI 消费路径）见 [editor-store 字体处理架构](../editor-store/README.md#字体处理架构)。

```ts
// 写入项目字体并加载
store.addFont({ fontFamily: 'MyFont', url: 'https://.../font.woff2', name: '我的字体' });
await store.loadFont('MyFont');
```

**业务层（react-editor 参考实现）**

| 入口 | 职责 |
| --- | --- |
| `project.getGlobalFont(fonts?)` | 从团队 API 拉取字体，写入 `globalFonts` 字体库 |
| `toolbar/text-toolbar.tsx` | 字体下拉：合并画布已用字体 + 项目字体 + 全局库，懒加载预览 |
| `side-panel/text-panel.tsx` | 上传本地字体（base64）、管理 `store.fonts` |

典型初始化顺序：

```ts
// 1. 先拉字体库（需要 token）
await project.getGlobalFont();

// 2. 再加载设计稿（loadJSON 会与 globalFonts 求交集）
await project.firstLoad();
```

### 直接访问 Editor Handler

需要更底层能力时，通过 `store.editor` 访问 `@ydesign/core` Handler：

```ts
store.editor?.objectsHandler.addJson(...)
store.editor?.historyHandler.undo()
store.editor?.imageCropHandler.cropCancel()
store.editor?.rendererHandler.toDataURL(...)
```

---

## 侧边栏（SidePanel）

### 内置 Section

| name | 面板 | 默认显示在 Tab 列表 |
| --- | --- | --- |
| `templates` | 模板库 | ✅ |
| `text` | 文字 | ✅ |
| `photos` | 图片素材 | ✅ |
| `shapes` | 形状 / 线条 | ✅ |
| `upload` | 本地上传 | ✅ |
| `background` | 背景 | ✅ |
| `layers` | 图层 | ✅ |
| `size` | 尺寸调整 | ✅ |
| `idphoto` | 证件照排版 | ❌（程序打开） |
| `inpaint` | AI 消除笔 | ❌（程序打开） |

### 筛选显示的 Section

```tsx
// 方式一：传 name 数组
<SidePanel
  store={store}
  sections={['text', 'photos', 'shapes', 'upload']}
  defaultSection="text"
/>

// 方式二：createDesignEditorApp 的 sections 参数同理
```

### 自定义 Section

```tsx
import { SectionTab, type Section } from '@ydesign/react-editor/side-panel';
import { MyPanel } from './MyPanel';

const MySection: Section = {
  name: 'my-panel',
  Tab: (props) => (
    <SectionTab name="自定义" {...props}>
      <MyIcon size={20} />
    </SectionTab>
  ),
  Panel: ({ store }) => <MyPanel store={store} />,
};

<SidePanel store={store} sections={[MySection, 'text', 'shapes']} />
```

### 程序打开特殊面板

```ts
store.openSidePanel('inpaint');  // 消除笔模式（工具栏会隐藏部分操作）
store.openSidePanel('idphoto');  // 证件照排版
```

`inpaint` 和 `idphoto` 打开后，侧边栏不可通过点击关闭，需由面板内逻辑结束。

---

## 工具栏（Toolbar）

工具栏根据**当前选中元素类型**自动切换：

| 元素 type | 工具栏组件 |
| --- | --- |
| `textbox` | `TextToolbar` |
| `image` | `ImageToolbar` |
| `path` / `rect` / `circle` / `ellipse` / `triangle` | `FigureToolbar` |
| 多选同类型 | 对应类型工具栏 |
| 多选不同类型 | `ManyToolbar` |
| 无选中 | `DefaultToolbar`（背景色、上传图片等） |
| 裁剪中 | `CropImageToolbar` |

### 替换右侧操作区

```tsx
<Toolbar
  store={store}
  components={{
    ActionControls: () => <MyDownloadButton store={store} />,
    // 也可替换：History / Position / Opacity / Lock / Duplicate / Remove / Group
  }}
/>
```

### 注册自定义元素工具栏

```ts
import { registerToolbarComponent } from '@ydesign/react-editor/toolbar';

registerToolbarComponent('my-type', MyTypeToolbar);
```

### 扩展工具栏子项

通过 `components` 传入以元素 type 为前缀的命名组件，由 `extendToolbar` 自动收集：

```tsx
<Toolbar
  store={store}
  components={{
    textMyFeature: () => <MyTextFeature store={store} />,
  }}
/>
```

---

## 顶栏与云端保存（Project）

`Topbar` 依赖 `ProjectContext`，用于文件菜单、设计名称、保存状态指示。

### 基本接入

```tsx
import { createProject, ProjectContext } from '@ydesign/react-editor/project';

const project = createProject({ store });

<ProjectContext.Provider value={project}>
  <Topbar store={store} logo="/logo.svg" onLogoClick={() => router.push('/')} />
</ProjectContext.Provider>
```

### Project 能力

| 属性 / 方法 | 说明 |
| --- | --- |
| `firstLoad(data?)` | 从 URL 参数或传入 JSON 加载设计 |
| `save()` | 手动触发保存（渲染缩略图 + 上传 + 更新记录） |
| `getGlobalFont(fonts?)` | 加载团队字体到全局字体库 |
| `status` | `loading` / `save` / `has-changes` / `saving` / `saved` |
| `name` | 设计标题（双向绑定） |
| `skipSaving` | 设为 `true` 可暂停自动保存 |
| `setLanguage(lang)` | 切换语言并持久化 |

自动保存：`project` 监听 `store.on('change')`，防抖 5 秒后调用 `save()`。需要 `token` 才会实际上传。

### 配置后端地址

```ts
import { setBaseURL } from '@ydesign/react-editor/config';

setBaseURL('https://your-api.com');
```

### URL 参数约定（与 demo 一致）

| 参数 | 说明 |
| --- | --- |
| `?id=xxx&type=me` | 从个人资产加载 |
| `?id=xxx&type=record` | 从作图记录加载 |
| `?createEmptyPoster=true` | 创建空白画布 |
| `?width=1000&height=1000&unit=px&dpi=72` | 空白画布尺寸 |
| `?createInfo={"bg":{"backgroundColor":"#fff"}}` | 空白画布背景 |
| `?open=<双重编码的图片URL>` | 空白画布并以图片填充 |
| `?sections=text,photos,shapes` | 限定侧边栏 |
| `?defaultSection=text` | 默认打开的侧边栏 |

---

## 配置与扩展

### 形状 / 线条库

```ts
import { PathShapeLibs, PathLineLibs } from '@ydesign/react-editor/config';
```

可在业务层基于这些配置扩展 `ShapesPanel` 的展示，或参考其结构自定义形状数据。

### 多语言

```ts
import { setTranslations } from '@ydesign/react-editor/config';
import zh from './translations/zh-ch.json';

setTranslations(zh, { validate: true });
```

翻译 key 分布在 `toolbar.*`、`sidePanel.*`、`topbar.*` 等命名空间。`translate('sidePanel.text')` 可在业务代码中使用。

### 替换 API 端点

```ts
import { setAPI, URLS } from '@ydesign/react-editor/config';

setBaseURL('https://your-api.com');
// URLS 提供 fontList、templateList、uploadImage、createRecord 等端点构造
```

### 主题与暗色模式

antd `ConfigProvider` 控制主色和暗色算法；画布区域背景通过 Tailwind 类名 `dark:bg-[#92969d]` 适配，需保证 `style.css` 已引入。

---

## 子路径导入

本包采用**多入口 ESM** 构建，支持按需导入以优化 tree-shaking：

```ts
// 主入口
import { DesignEditorApp, createDesignEditorApp } from '@ydesign/react-editor';

// 子模块
import { Toolbar, registerToolbarComponent } from '@ydesign/react-editor/toolbar';
import { SidePanel, DEFAULT_SECTIONS } from '@ydesign/react-editor/side-panel';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import createStore from '@ydesign/react-editor/model/store';
import { createProject } from '@ydesign/react-editor/project';
import { PathShapeLibs, setTranslations, setBaseURL } from '@ydesign/react-editor/config';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { unitToPx, pxToUnitRounded } from '@ydesign/react-editor/utils/unit';
import { useLock } from '@ydesign/react-editor/hooks/use-lock';
```

完整导出列表见 [`package.json` exports 字段](./package.json)。

---

## 构建产物

`pnpm build` 产出两类产物：

| 产物 | 路径 | 格式 | 适用场景 |
| --- | --- | --- | --- |
| ESM 多入口 | `dist/**/*.js` | ESM | npm / Vite / Webpack 等打包器 |
| UMD 单文件 | `dist/react-editor.bundle.js` | UMD | CDN / `<script>` 标签 |

- **ESM**：peer 依赖和 `@ydesign/core` 不内联，由宿主项目提供；保留空白以维持 tree-shaking。
- **UMD**：React、mobx、antd 等全部内联，暴露 `window.YDesignEditor`。
- 样式统一在 `dist/style.css`，路径 `@ydesign/react-editor/style.css`。

---

## 依赖说明

### Peer 依赖（宿主项目必须安装）

`react`、`react-dom`、`antd`、`mobx`、`mobx-react-lite`、`mobx-state-tree`、`styled-components`

### 传递依赖（自动安装）

`@ydesign/core` 列在本包的 `dependencies` 中，`npm install @ydesign/react-editor` 时会自动安装。标准集成**无需**在业务 `package.json` 中声明。

**需要手动安装 `@ydesign/core` 的情况：** 业务代码直接 `import from '@ydesign/core'`（如自定义 Handler、`ITemplate` 类型）。pnpm 严格模式下传递依赖不可直接 import：

```bash
pnpm add @ydesign/core
```

更多脚手架层面的说明见 [create-ydesign · 依赖说明](https://github.com/liaojunhao/react-fabric-editor/blob/master/packages/create-ydesign/README.md#依赖说明)。

---

## License

1. 非商业产品与本地开发可免费使用。
2. 商业使用需购买授权：https://ydesign.com/
3. 请遵守版权协议。

详见 [LICENSE](./LICENSE)。
