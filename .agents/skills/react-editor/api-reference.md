# @ydesign/react-editor — API Reference（给 AI / 集成方）

画布引擎在 **`@ydesign/core`（Fabric.js）**；状态在 **`@ydesign/editor-store`**（经 `react-editor/model/store` re-export）。  
UI 在 **`@ydesign/react-editor`**。业务层（Project / Topbar / 远端 API）在 **`apps/demo`**，不在 SDK 内（0.5.0+）。

---

## 0. 一句话心智模型

| 你想做什么 | 用哪里 |
| --- | --- |
| 改 UI / 会话 / 侧栏 / 单位 / 字体列表 | **`store.*`** |
| 日常增删改元素、画板尺寸/背景、常用导出、简单图层 | **优先 `store.*`（便利封装）** |
| 历史、真实缩放、对齐、锁定、裁剪、滤镜、描边、消除笔、标尺、组合… | **`store.editor?.xxxHandler`** |
| 自动保存 / 顶栏 / 业务 API | **业务项目（见 demo）**，不是 SDK |

**口令：Store = 可观察应用状态 + 高频便利；Handler = 画布引擎能力面。**  
不要为了「学 Polotno」再在 Store 上堆一层与 Handler 完全重复的 API——现有封装保留兼容，新能力优先放 Handler / core。

`store.editor` 在 **`Workspace` 挂载前为 `null`**。

---

## 1. 分层

```
业务方（demo / 你的 App）
  project / topbar / api / 自定义 Section
        │
@ydesign/react-editor          UI 骨架：SidePanel / Toolbar / Workspace
        │
@ydesign/editor-store          store（MST）← 本文 API 主体
        │ store.editor
@ydesign/core                  Editor + *Handler（Fabric）
```

`packages/react-editor/src/model/store.ts` **只是 re-export** → 实现看 `packages/editor-store/src/store.ts`。

---

## 2. API 决策表（先看这张）

### A. 只用 Store（无 Handler 等价，或 Store 才是语义入口）

| API | 说明 |
| --- | --- |
| `openSidePanel(name)` / `openedSidePanel` | 侧栏 UI |
| `setUnit({ unit, dpi })` / `unit` / `dpi` | 显示单位（**仅 Store**） |
| `rulesVisible` / `bleed` / `bleedVisible` | 标尺/出血 UI 状态 |
| `token` / `_key` / `custom` / `name` | 会话与扩展字段 |
| `fonts` / `addFont` / `removeFont` / `loadFont` | 字体域（Store 管列表与加载） |
| `selectedElementsIds` / `selectElements(ids)` | **选中 id 的 MST 状态**（见 §5 易混点） |
| `scale` / `setScale` | **缩放显示值**（见 §5 易混点） |
| `on('change', cb)` / `objects` | 对象快照变更（自动保存用） |
| `saveAsImage(...)` | `toBlob` + 下载文件（Store 独有便利） |

### B. 优先用 Store（薄封装 → Handler）

| Store | 实际转发 |
| --- | --- |
| `set(opts, el?)` | `objectsHandler.update` |
| `addElement(json, …)` | `objectsHandler.addJson` |
| `deleteElements(ids)` | `objectsHandler.remove` |
| `clone()` | `objectsHandler.clone` |
| `getElementById` / `selectedElements` / `selectedShapes` / `find` | `objectsHandler.findOneById` 等 |
| `setSize({ width, height })` | `workareaHandler.setSize`（宽高经事件回写 `store.width/height`） |
| `setBackgroundColor(color, isHistory?)` | UI 镜像 + `workareaHandler.setWorkareaBgColor` |
| `toJSON` / `toObject` / `toBlob` / `toDataURL` | `rendererHandler.*` |
| `loadJSON(data)` | 字体匹配 + `sceneHandler.importFromJSON` + 同步尺寸/背景 |
| `moveElementsUp/Down/Top/Bottom` / `canMove*` | `layerHandler.*` |

### C. 必须用 Handler（`store.editor?.xxxHandler`）

| Handler | 典型能力 |
| --- | --- |
| `historyHandler` | `init` / `undo` / `redo` / `save` |
| `zoomHandler` | **真实**缩放：`zoomIn` / `zoomToFit` / `zoomToRatio`… |
| `objectsHandler` | `group` / `ungroup` / `setTextStyle` / `clear` / `select(objects)` / `createPath`… |
| `alignmentHandler` | 对齐 / 分布 |
| `lockHandler` | `lock` / `unlock` |
| `imageCropHandler` | 裁剪模式 |
| `imageFiltersHandler` | 滤镜 |
| `imageStrokeHandler` | 描边 |
| `inpaintHandler` | AI 消除笔 |
| `rulerHandler` / `guidelinesHandler` | 标尺 / 智能参考线 |
| `hotkeyHandler` | 快捷键 |
| `layerHandler` | 高级图层排序（超出 `moveElements*` 时） |
| `workareaHandler` | 高级画板（`setZoomAuto` 等） |
| `sceneHandler` | 直接 `importFromJSON`（绕过 Store 字体逻辑时） |
| `rendererHandler` | 与 Store `to*` 同能力，低层入口 |
| `eventHandler` / `resizeHandler` / `customHandler` | 内部交互，一般业务勿直接调 |

### D. 陷阱 / 空壳（不要当正式 API）

| 符号 | 问题 |
| --- | --- |
| `store.clear()` | **空 stub** → 用 `objectsHandler.clear()` |
| `store.setElementZIndex` | **空 stub** → 用 `moveElements*` / `layerHandler` |
| `store.selectElements(ids)` vs `objectsHandler.selectElements(objs)` | **同名异义**：前者只写 MST ids；后者改 canvas 选区 |
| `store.setScale` vs `zoomHandler.*` | 前者只改 UI 数字；真实视口缩放用 zoomHandler |

---

## 3. 快速接入

```ts
import createStore from '@ydesign/react-editor/model/store';
import '@ydesign/react-editor/style.css';

const store = createStore({ key: 'YOUR_LICENSE_KEY' });
```

```tsx
import {
  DesignEditorContainer, SidePanelWrap, WorkspaceWrap,
} from '@ydesign/react-editor';
import { SidePanel } from '@ydesign/react-editor/side-panel';
import { Toolbar } from '@ydesign/react-editor/toolbar';
import { Workspace } from '@ydesign/react-editor/canvas/workspace';
import { ZoomButtons } from '@ydesign/react-editor/toolbar/zoom-buttons';

// Topbar / Project 来自业务层（apps/demo），不要从 @ydesign/react-editor/topbar|project 导入

<DesignEditorContainer>
  <SidePanelWrap>
    <SidePanel store={store} defaultSection="templates" />
  </SidePanelWrap>
  <WorkspaceWrap>
    <Toolbar store={store} />
    <Workspace store={store} />
    <ZoomButtons store={store} />
  </WorkspaceWrap>
</DesignEditorContainer>
```

初始化（**必须在 Workspace 挂载后**）：

```ts
useEffect(() => {
  store.setSize({ width: 1080, height: 1080 });
  store.setUnit({ unit: 'px', dpi: 72 });
  store.setBackgroundColor('#ffffff', false);
  store.editor?.objectsHandler.updateContextObjects();
  store.editor?.historyHandler.init();
}, []);
```

---

## 4. Store API 明细（按场景）

### 4.1 选中

```ts
store.selectElements(['id-1']);     // 只更新 MST 选中 ids（图层面板等会配合改 canvas）
store.selectedElementsIds;
store.selectedElements;             // FabricObject[]（经 objectsHandler 查找）
store.selectedShapes;               // 展开 group 后的子元素
store.getElementById('id');
store.find((el) => el.type === 'textbox');
```

要从代码驱动**画布选区**：

```ts
const obj = store.getElementById('id');
if (obj) store.editor?.objectsHandler.select([obj]); // 或 selectElements([obj])
```

### 4.2 画板 / 单位 / 背景 / 缩放显示

```ts
store.setSize({ width: 1080, height: 1080 });
store.width; store.height;          // 事件回写

store.setUnit({ unit: 'px', dpi: 72 }); // px | mm | cm | in —— 仅 Store
store.setBackgroundColor('#ffffff', false); // 第二参：是否记历史

store.setScale(1.5);                // UI 比例数字
store.scale;
// 真实缩放：
store.editor?.zoomHandler.zoomToFit();
store.editor?.zoomHandler.zoomToRatio(1.5);
```

### 4.3 元素 CRUD

```ts
await store.addElement({
  type: 'textbox',
  text: '双击编辑文字',
  fontFamily: 'Roboto',
  fontSize: 44,
  left: 100, top: 100, width: 400,
}, /* isHistory? */, /* autoSelect? default true */);

store.set({ fontSize: 48 }, element);
store.set({ fill: 'red' });         // 省略 element → 当前选中
store.deleteElements(['id1']);
store.clone();
```

常见 `type`：`textbox` | `image` | `path` | `rect` | `circle` | `ellipse` | `triangle` | `group`。

组合 / 高级对象操作 → `objectsHandler.group` / `ungroup` / `setTextStyle`…

### 4.4 图层（简单）

```ts
store.moveElementsUp(ids);
store.moveElementsDown(ids);
store.moveElementsTop(ids);
store.moveElementsBottom(ids);
store.canMoveElementsUp(ids);
```

更细的目标索引排序 → `layerHandler.updateLayerOrderByTargetIndex` 等。

### 4.5 导入 / 导出 / 多页落点

> 多页心智模型（数据流 / 加载落点 / 切页保存 / 统一时间线）：`docs/architecture/multi-page-scenes.md` 文首 **逻辑关系总览**。

```ts
await store.loadJSON(templateData);   // 含字体交集逻辑；默认 mode: 'replace'
const json = store.toJSON();          // 仅当前画布
const doc = store.toDocumentJSON();   // 多页工程（业务持久化）
const blob = await store.toBlob({ multiplier: 2, format: 'png', quality: 0.9 });
await store.saveAsImage({ multiplier: 1, format: 'jpeg', fileName: 'design' });
const dataUrl = await store.toDataURL({ multiplier: 2 });
```

**产品决策（先选场景，再选 API）：**

| 你想做什么 | 调用 |
| --- | --- |
| 打开 / 恢复整个工程 | `loadJSON(data)` |
| 把另一份**工程**的页全部并进来 | `loadJSON(data, { mode: 'append' })` |
| 用**一页内容**覆盖当前/指定页 | `replacePage(pageJson)` 或 `loadJSON(..., { mode: 'replace-page' })` |
| 在末尾**加一页**（单页模板） | `importPage(pageJson)` |

```ts
await store.importPage(singlePage);                 // ≡ append 单页
await store.replacePage(singlePage);                // ≡ replace-page
await store.loadJSON(multiDoc, { mode: 'append' }); // 追加多页工程的全部 pages
```

`LoadJSONOptions`：`mode` / `pageId` / `insertAt` / `activate` / `mergeFonts`。

**模板面板 ≠ 工程导入。** 点模板卡时先抽单页，再选落点：

```ts
const parsed = parseDocumentInput(content);
const page = singleTemplateFromParsedInput(parsed) ?? content;
await store.replacePage(page); // 推荐：覆盖当前页
await store.importPage(page);  // 末尾加这一页
await store.loadJSON(content); // 整工程顶替（保留原文档 pages）
```

### 4.5.3 统一撤销 / 重做

```ts
store.hasUndo; store.hasRedo;  // 统一时间线非空
await store.undo();            // 按发生顺序倒序：后发生的先撤
await store.redo();
```

不要直接 `historyHandler.undo()`，否则会漏掉页增删 / 模板增换页，也绕过时间线。

已知限制：

- 仅切页（`setActivePage`）不进历史；离开页时**缓存**画布栈，切回后还原（不剥其它页的 `canvas` 标记）
- 页增删复制 / `importPage` / `replacePage` 进 `document` 快照，可与页内编辑交错撤销
- 页内编辑走 canvas `HistoryHandler`；时间线里存 `{ kind:'canvas', pageId }`
- **禁止文档栈永远优先**——删页后再改字，Undo 应先撤改字
- **改字后删页再 Undo**：恢复页后仍可继续撤改字（按页缓存）
- `loadJSON(replace)` 打开工程会清空整条时间线与按页缓存
- `thumbnail` 只能从当前 canvas 导出；`importPage` 已在切页前刷新旧页缩略图
### 4.6 UI 状态

```ts
store.openSidePanel('text');
store.openSidePanel('');              // 关闭
store.openedSidePanel;

store.on('change', (objects) => { /* 对象快照变了 */ });
```

沉浸式面板（如消除笔）用自定义 `Section` + `nonClosable: true`，见 demo `sections/`。

### 4.7 字体

```ts
store.addFont({ fontFamily: 'MyFont', url: 'https://.../font.woff2', name: '我的字体' });
await store.loadFont('MyFont');
store.removeFont('MyFont');
```

`loadJSON` 会按模板与 `globalFonts` 求交集。团队字体拉取在业务 `project.getGlobalFont()`。

---

## 5. 易混点（必读）

### 选中双通道

| | Store | objectsHandler |
| --- | --- | --- |
| API | `selectElements(string[])` | `select` / `selectElements(FabricObject[])` |
| 作用 | 写 MST `selectedElementsIds` | 改 Fabric 活动对象 |
| 回写 | 画布选区变化 → event → Store ids | — |

UI 组件通常两边配合；**不要假设**只调 `store.selectElements` 就会高亮画布。

### 缩放双通道

| | Store | zoomHandler |
| --- | --- | --- |
| API | `setScale` / `scale` | `zoomToFit` / `zoomToRatio`… |
| 作用 | UI 显示用比例 | 真实 viewport 变换 |

`ZoomButtons` 等会调 Handler，再把比例回写到 `store.scale`。

### 为什么会有 Store 封装？

历史原因：参考 Polotno「一切走 store」的 DX，同时底层是 Fabric Handler。  
**设计原则（现行）**：

1. 高频、跨 UI 复用、需要可观察镜像 → 可留在 Store（B 类）
2. 强引擎能力、模式化工具（裁剪/滤镜/历史）→ 只暴露 Handler（C 类）
3. 新增 API **不要**再无脑复制 Polotno；先问「是否已有 Handler」

---

## 6. Handler 速查

挂载：`store.editor`（Workspace 之后）。共约 19 个，详见 `packages/core`。

```ts
store.editor?.historyHandler.undo();
store.editor?.objectsHandler.group();
store.editor?.alignmentHandler.alignCenter();
store.editor?.imageCropHandler.cropCancel();
store.editor?.inpaintHandler.activate('brush');
store.editor?.guidelinesHandler.setConfig({ showThreshold, snapThreshold });
```

---

## 7. UI 扩展（react-editor）

### SidePanel

内置 `DEFAULT_SECTIONS`：`templates` | `text` | `photos` | `shapes` | `upload` | `background` | `layers` | `size`。  
证件照 / 消除笔等业务面板 → demo `sections/`，用 `nonClosable`。

```tsx
import { SidePanel, DEFAULT_SECTIONS, type Section } from '@ydesign/react-editor/side-panel';

<SidePanel store={store} sections={[...DEFAULT_SECTIONS, MySection]} />
```

### Toolbar

按选中类型切换：`TextToolbar` / `ImageToolbar` / `FigureToolbar` / `DefaultToolbar` / `CropImageToolbar`…

```tsx
<Toolbar
  store={store}
  components={{
    ActionControls: () => <MyDownload store={store} />,
    TextAiWrite: () => <MyAiWrite store={store} />, // 前缀 Text → 仅文字工具栏
  }}
/>
```

`extendToolbar` 按组件名前缀过滤：`Text*` / `Image*` / `Default*` / `Figure*`。

---

## 8. 业务层（不在 SDK）

参考 `apps/demo`：

| 能力 | 位置 |
| --- | --- |
| Project / 自动保存 | `demo/src/project.ts` |
| Topbar / 高级下载 | `demo/src/topbar/` |
| API | `demo/src/utils/api.ts` |
| TextAiWrite | `demo/src/toolbar/` |

已移除：`@ydesign/react-editor/project`、`/topbar`、`setBaseURL` / `setAPI`。

---

## 9. Config

```ts
import { setTranslations, PathShapeLibs, PathLineLibs } from '@ydesign/react-editor/config';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { unitToPx, pxToUnitRounded } from '@ydesign/react-editor/utils/unit';
```

---

## 10. Gotchas

1. `store.editor` 在 Workspace 挂载前为 `null`
2. 初始化后调用 `objectsHandler.updateContextObjects()` + `historyHandler.init()`
3. 改元素用 `store.set`，不要学 Polotno 的 `element.set`
4. 必须 `import '@ydesign/react-editor/style.css'`
5. 读 store 的组件包 `observer()`
6. 直接 `import from '@ydesign/core'` 时，pnpm 需显式安装 `@ydesign/core`
7. 不要调用空 stub：`store.clear` / `setElementZIndex`

---

## 11. 包路径

```
packages/
  core/            # Editor + Handlers（Fabric）
  editor-store/    # createStore 实现
  react-editor/    # UI + 内置 shadcn 组件；model/store 为 re-export
apps/demo/         # 业务参考实现
```
