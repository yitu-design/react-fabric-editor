# 多页模式（Multi-Page / Pages）实现说明

> 状态：**Implemented（M0–M3 MVP 已落地）**  
> 决策日期：2026-07-15 · 实现补全：2026-07-16  
> 关联：[product-boundaries.md](./product-boundaries.md)、公开文档 [scenes · 多页场景](../../apps/docs/docs/store-api/scenes.md)  
> UI 参考：Polotno `PagesTimeline` **无动画多页条**样式（仅样式；渲染与数据模型独立，底层为 Fabric.js）

---

## 1. 一句话结论

**多页 = 多份页面 JSON 的编排，不是多套 Fabric Canvas。**  
一个 `store` / 一个 `Editor` / 一张画布；切页 = 序列化当前页 → 深拷贝热加载目标页。

| 层 | 包 | 职责 |
|----|-----|------|
| **引擎** | `@ydesign/core` · `SceneHandler` | `exportToJSON` / `importFromJSON`（深拷贝）/ `switchScene` / `toThumbnail` / `createBlankScene`；事件 `scene:willChange` / `scene:changed` |
| **状态** | `@ydesign/editor-store` | `pages[]` / `activePageId` / CRUD；`loadJSON` / `toDocumentJSON` / `saveAsJSON` |
| **文档模型** | `editor-store/src/document.ts` | 对外 `DesignDocument` ↔ 内存 `PageSnapshot` ↔ Fabric `ITemplate` |
| **UI** | `@ydesign/react-editor/pages` | `<Pages store={store} />`：显隐按钮 + 缩略图条 + 增删复制切页 |
| **Demo** | `apps/demo` | 接入 Pages；本地草稿 `ydesign-demo-draft`；Download 支持 JSON |

---

## 2. 产品形态

### 2.1 UI（已实现）

布局约定（与 Polotno 扁平用法一致）：

```tsx
<WorkspaceWrap>
  <Toolbar store={store} />
  <Workspace store={store} />
  <ZoomButtons store={store} />
  <RulerButton store={store} />
  <Pages store={store} />   {/* height:0 壳 + 可选展开的缩略图条 */}
</WorkspaceWrap>
```

行为：

- 左下角 **「Pages」** 按钮：与 Zoom / Ruler 同为 `height: 0` + `bottom: 20px` 浮层，水平对齐
- 展开后底部横向缩略图条：高 60px、宽高比定宽、圆角 15、主色描边选中态
- 末尾 **+** 新建页；当前页悬停 **⋯** → 复制 / 新建 / 删除
- 画布变更后 **300ms 防抖**刷新当前页缩略图（Fabric `object:*` + editor 事件 + `backgroundColor`）

### 2.2 非目标（首期未做）

- 多 canvas 并行、时间轴 / 动画 / 音轨
- 跨页剪贴板、拖拽排序
- 多页 PDF / 逐页 zip（M5）

---

## 3. 三层数据模型

```mermaid
flowchart LR
  subgraph disk [磁盘 / 下载 / 接口]
    Doc["DesignDocument\npages[]"]
  end

  subgraph store [editor-store 内存]
    Pages["pages[].data\nITemplate"]
    Active["activePageId"]
  end

  subgraph core [core · Fabric]
    Canvas["单 canvas"]
  end

  Doc -->|"loadJSON\ntemplateFromPageRecord"| Pages
  Pages -->|"importFromJSON\n仅 active"| Canvas
  Canvas -->|"exportToJSON\n_commitActivePage"| Pages
  Pages -->|"toDocumentJSON\npageRecordForExport"| Doc
```

### 3.1 对外 JSON：`DesignDocument`

由 `store.toDocumentJSON()` / `saveAsJSON()` 产出。**不含** `schemaVersion`、`audios`；页内 **不含** `thumbnail`、`name`（仅内存 UI）。

```json
{
  "width": 1080,
  "height": 1080,
  "fonts": [],
  "pages": [
    {
      "id": "NkMmT-bgA2-xxxx",
      "objects": [/* Fabric 对象，含 id=workarea */],
      "width": 1080,
      "height": 1080,
      "background": "#ffffff",
      "bleed": 0,
      "clipPath": {},
      "version": "6.9.1"
    }
  ],
  "activePageId": "NkMmT-bgA2-xxxx",
  "unit": "px",
  "dpi": 72,
  "custom": null
}
```

类型定义：`packages/editor-store/src/document.ts` → `DesignDocument` / `PageRecord`。

### 3.2 Store 内存：`Page` MST 模型

```ts
pages: Array<{
  id: string;
  name: string;          // UI 用
  width: number;
  height: number;
  thumbnail: string;     // dataURL，可丢可重算
  data: ITemplate | null; // Fabric 可 import 的真相
}>
activePageId: string
```

真相在 **`pages[].data`**，缩略图不是真相。

### 3.3 Fabric 单页：`ITemplate`

```ts
{ version: string; objects: ILayer[]; clipPath?: Rect }
```

`SceneHandler.importFromJSON` / `exportToJSON` 只处理这一层。

---

## 4. 加载流程：`store.loadJSON`

入口：`parseDocumentInput(data)`（`document.ts`）。

| 入参形态 | 判定 | 结果 |
|----------|------|------|
| `{ pages: [...], width }` | `isDesignDocument` 或兜底 `pages[]` | 多页文档 |
| `{ kind: 'ydesign-document', scenes }` | 旧信封 | 转成 `DesignDocument` 再加载 |
| `{ objects: [...] }` | 单页 Fabric JSON | `_loadTemplateData` → `ensurePagesInitialized` 包成 1 页 |

多页路径：

1. `pages.clear()`，对每个 `PageRecord` 调用 `templateFromPageRecord` → 写入 `pages[].data`（**深拷贝**）
2. 设置 `activePageId`、文档级 `width/height/unit/dpi/fonts`
3. 仅对 **当前页** `_loadTemplateData` → `sceneHandler.importFromJSON`
4. `refreshPageThumbnail()`

`templateFromPageRecord`：把对外 `objects` / `background` / `clipPath` 转成 `ITemplate`；若无 workarea 则补默认 rect。

---

## 5. 切页 / 增删改

### 5.1 `setActivePage(id)`

1. `ensurePagesInitialized()`（空列表时从画布建第一页）
2. `_commitActivePage()`：`exportToJSON()` 写入当前页 `data`，并从 workarea 同步宽高
3. `refreshPageThumbnail()`（离开页）
4. `selectElements([])` → `sceneHandler.switchScene(deepClone(target.data))`
5. 更新 `activePageId`、store 的 `width/height/backgroundColor`
6. 再刷新页缩略图

### 5.2 其它 API

| API | 行为 |
|-----|------|
| `addPage(partial?)` | 提交当前页 → `createBlankScene` → push → `setActivePage` |
| `clonePage(id?)` | 提交 → 深拷贝源 `data` → 新 id → 切过去 |
| `deletePage(id)` | 至少保留 1 页；删当前页时**先切上一页**（无则下一页）再 `destroy` |
| `renamePage` / `movePage` | 元数据 / 排序 |
| `refreshPageThumbnail` | 仅刷新 **当前** active 页 |

**兼容别名（deprecated）：** `scenes` / `activeSceneId` / `setActiveScene` / `addScene` / `cloneScene` / `deleteScene` 等仍指向上述实现。

### 5.3 深拷贝铁律（踩坑复盘）

`importFromJSON` 会 **mutate** `template.objects`。若多页共享同一引用，切页/复制会污染其它页。

因此：

- `SceneHandler.importFromJSON` 入口必 `JSON.parse(JSON.stringify(...))`
- `exportToJSON` 返回深拷贝
- `switchScene` / `clonePage` / `_commitActivePage` 全程独立快照

---

## 6. Core · `SceneHandler` API

文件：`packages/core/src/handlers/SceneHandler.ts`

| 方法 | 说明 |
|------|------|
| `exportToJSON()` | 当前 canvas → `ITemplate`（深拷贝） |
| `importFromJSON(template)` | 清空非 workarea → formatObjects → `loadFromJSON` → auto / history.init / 描边恢复 |
| `switchScene(template, { fromId, toId })` | `scene:willChange` → discard 选区 → import → `scene:changed` |
| `createBlankScene({ width, height, background })` | 仅保留 workarea 的空白页 JSON |
| `toThumbnail({ multiplier })` | 低倍 `rendererHandler.toDataURL`（默认 0.2） |

历史策略：切页时 `historyHandler.init()`，**每页独立撤回栈**（与 import 一致）。

---

## 7. UI · `<Pages />`

文件：`packages/react-editor/src/pages/pages.tsx`  
导出：`@ydesign/react-editor/pages`

```tsx
import { Pages } from '@ydesign/react-editor/pages';

<Pages store={store} defaultOpened />
```

实现要点：

- `ToggleWrap`：`height: 0` + `bottom: 20px`（与 ZoomButtons 同款定位技巧）
- 展开时 `Panel` 占文档流底部，不挡画布浮层控件
- 缩略图：`store.pages[].thumbnail`；点击 → `setActivePage`

---

## 8. Demo 行为

### 8.1 本地草稿

- Key：`localStorage['ydesign-demo-draft']`
- 无远程 `id` 时 `firstLoad` 优先读草稿 → `loadJSON`
- 画布 `change` / 页数或 `activePageId` 变化 → 约 800ms `toDocumentJSON()` 写入
- 线上接口就绪后可换远程持久化，草稿仅作本地兜底

### 8.2 下载 JSON

`apps/demo/src/topbar/download-button.tsx`：文件类型可选 PNG / JPEG / **JSON**。  
JSON → `store.saveAsJSON()`，便于排查多页结构。

---

## 9. 验收清单（MVP）

- [x] 可添加 ≥2 页并来回切换，内容与背景不丢  
- [x] `loadJSON(多页 DesignDocument)` 恢复页数与当前页  
- [x] 单页旧 JSON 仍能打开（自动包成 1 页）  
- [x] `<Pages />` 缩略图、高亮、新建、复制、删除  
- [x] 切页不泄漏选区；history 按页重置  
- [x] 深拷贝隔离，复制页不污染源页  
- [x] 删当前页跳转到上一页并正确渲染  
- [x] Demo 本地草稿刷新可恢复  
- [x] 下载 JSON 无 `schemaVersion` / `audios`  

---

## 10. 后续（未做）

| 阶段 | 内容 |
|------|------|
| M4 | 跨页剪贴板；缩略图条拖拽排序 |
| M5 | 多页 PDF / 逐页 PNG zip；对接 `@ydesign/core/node` |

---

## 11. 相关代码锚点

| 路径 | 说明 |
|------|------|
| `packages/core/src/handlers/SceneHandler.ts` | 引擎切页 / 导入导出 / 缩略图 |
| `packages/editor-store/src/document.ts` | `DesignDocument`、parse / 转换 |
| `packages/editor-store/src/store.ts` | `pages` API、`loadJSON` / `toDocumentJSON` / `saveAsJSON` |
| `packages/react-editor/src/pages/pages.tsx` | Pages UI |
| `apps/demo/src/App.tsx` | 挂载 `<Pages />` |
| `apps/demo/src/project.ts` | 本地草稿 |
| `apps/demo/src/topbar/download-button.tsx` | 下载 JSON |
| `apps/docs/docs/store-api/scenes.md` | 对外说明 |

---

## 12. 包边界（必须遵守）

1. **`core` 不感知 React UI** — 不 import `pages/`。  
2. **缩略图不是真相** — 真相在 `pages[].data`。  
3. **不要为多页克隆多份 Editor** — 单 canvas。  
4. **业务持久化优先 `toDocumentJSON()`** — `toJSON()` 只导出当前画布。  
5. **Polotno 只参考 UI 样式** — 不照搬其 Page 元素模型与时间轴。
