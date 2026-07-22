# 多页模式（Multi-Page / Pages）实现说明

> 状态：**✅ Implemented（编辑器多页 MVP 已完成，可进入正常使用与后续迭代）**
> 决策日期：2026-07-15 · 功能完成：2026-07-17
> 关联：[product-boundaries.md](./product-boundaries.md)、公开文档 [scenes · 多页场景](../../apps/docs/docs/store-api/scenes.md)  
> UI 参考：Polotno `PagesTimeline` **无动画多页条**样式（仅样式；渲染与数据模型独立，底层为 Fabric.js）

---

## 0. 完成状态与验证范围

当前编辑器已经正式具备多页能力：

- 多页文档加载与导出
- 旧单页 JSON 自动包装成 Page 1
- 新建、复制、删除、切换页面
- 当前页数据提交与深拷贝隔离
- 页面缩略图、远程 `thumb` / `thumbnail` 兼容
- Demo 本地多页草稿恢复
- 切页不触发自动保存
- 切页重置撤销 / 重做栈，并同步工具栏禁用状态

2026-07-17 收尾验证：

- `@ydesign/core` build 通过
- `@ydesign/editor-store` build 通过
- `@ydesign/react-editor` typecheck + 两种产物 build 通过
- `apps/demo` TypeScript + Vite build 通过
- 主流程已人工验证：单页兼容、多页增删复制切换、缩略图、草稿、撤销 / 重做 UI

目前没有专门的多页自动化测试，因此“功能完成”代表 **MVP 功能与构建验证完成**，不等于所有极端组合均已自动证明。后续重点回归：

- 大量页面 / 大图下的加载与缩略图性能
- 图片跨域失败时的缩略图降级
- 快速连续切页与保存定时器竞争
- 多页 PDF / ZIP、跨页剪贴板等后续能力

---

## 1. 一句话结论

**多页 = 多份页面 JSON 的编排，不是多套 Fabric Canvas。**  
一个 `store` / 一个 `Editor` / 一张画布；切页 = 序列化当前页 → 深拷贝热加载目标页。

| 层 | 包 | 职责 |
|----|-----|------|
| **引擎** | `@ydesign/core` · `SceneHandler` | `exportToJSON` / `importFromJSON`（深拷贝）/ `switchScene` / `toThumbnail` / `createBlankScene` |
| **状态** | `@ydesign/editor-store` | `pages[]` / `activePageId` / CRUD；`loadJSON` / `toDocumentJSON` / `toDraftJSON` / `saveAsJSON` |
| **文档模型** | `editor-store/src/document.ts` | 对外 `DesignDocument` ↔ 内存 `PageSnapshot` ↔ Fabric `ITemplate` |
| **UI** | `@ydesign/react-editor/pages` | `<Pages store={store} />`：显隐按钮 + 缩略图条 + 增删复制切页 |
| **Demo** | `apps/demo` | 接入 Pages；本地草稿 `ydesign-demo-draft`；Download 支持 JSON |

---

## 2. 端到端处理流程

### 2.1 启动加载（Demo）

```mermaid
sequenceDiagram
  participant App as App.tsx
  participant WS as WorkspaceCanvas
  participant Proj as project.ts
  participant Store as store.loadJSON
  participant Pages as Pages UI

  App->>WS: mount → new Editor → _setEditor
  App->>Proj: firstLoad() / loadById
  Proj->>Store: loadJSON(draft | api | mock)
  Store->>Store: parseDocumentInput
  Store->>Store: 填 pages[]，import 当前页
  Store->>Store: refreshPageThumbnail + hydrateMissingThumbnails
  App->>Store: ensurePagesInitialized()
  Proj->>Proj: status = save
  Pages->>Store: 防抖刷新当前页缩略图
```

要点：

1. `Workspace` 挂载后 `store.editor` 才有值；`loadJSON` 若过早调用会直接 return。
2. Demo `loadData()` 在 `useEffect([])` 里只执行一次；**改代码后需硬刷新**，Fast Refresh 不一定重跑 effect。
3. `ensurePagesInitialized()` 在加载末尾调用：若 `pages` 已有则 `_commitActivePage()`，把当前画布写回 active 页。

### 2.2 编辑与保存

```mermaid
flowchart TD
  A[用户改画布] --> B[objectsHandler.updateContextObjects]
  B --> C[store.objects 变更]
  C --> D[store.on change]
  D --> E{status === loading?}
  E -->|是| F[跳过]
  E -->|否| G[schedulePersistDraft 800ms]
  G --> H[toDraftJSON 含 thumbnail]
  H --> I[localStorage ydesign-demo-draft]
  D --> J[requestSave 5s]
  J --> K{有 token?}
  K -->|否| L[persistDraft 本地]
  K -->|是| M[远程上传]
```

### 2.3 切页

1. `_commitActivePage()` — 当前画布 → `pages[active].data`
2. `refreshPageThumbnail()` — 离开页缩略图
3. `switchScene(deepClone(target.data))` — 热加载目标页
4. 更新 `activePageId` / `width` / `height` / `backgroundColor`
5. 再 `refreshPageThumbnail()` — 进入页缩略图

```mermaid
sequenceDiagram
  actor User as 用户
  participant UI as Pages UI
  participant Store as editor-store
  participant Scene as SceneHandler
  participant Canvas as Fabric Canvas

  User->>UI: 点击目标页
  UI->>Store: setActivePage(targetId)
  Store->>Scene: exportToJSON()
  Scene-->>Store: 当前页 ITemplate
  Store->>Store: 写回 pages[activePageId].data
  Store->>Scene: toThumbnail()
  Scene-->>Store: 离开页 thumbnail
  Store->>Store: 清空 selectedElementsIds
  Store->>Scene: switchScene(deepClone(target.data))
  Scene->>Canvas: clear + loadFromJSON
  Canvas-->>Scene: 新 workarea
  Scene-->>Store: workarea
  Store->>Store: 更新 activePageId / width / height / background
  Store->>Scene: toThumbnail()
  Scene-->>Store: 进入页 thumbnail
  Store-->>UI: MST 响应式刷新
```

> 顺序不能颠倒：如果先切页再 `_commitActivePage()`，导出的会是目标页 Canvas，
> 原页面最后一次编辑将无法写回 `pages[].data`。

### 2.4 导出

| 方法 | 用途 | 含 `thumbnail`? |
|------|------|----------------|
| `toJSON()` | 仅当前画布 Fabric JSON | 否 |
| `toDocumentJSON()` | 业务持久化 / 下载 JSON | **否**（`pageRecordForExport` 去掉 UI 字段） |
| `toDraftJSON()` | Demo 本地草稿 | **是**（保留 `thumbnail` / `name` 缓存） |
| `saveAsJSON()` | 浏览器下载 | 走 `toDocumentJSON()` |

---

## 3. 三层数据模型

```mermaid
flowchart LR
  subgraph disk [磁盘 / 下载 / 接口]
    Doc["DesignDocument\npages[]"]
    Draft["本地草稿\n+ thumbnail 缓存"]
  end

  subgraph store [editor-store 内存]
    Pages["pages[].data\nITemplate"]
    Thumb["pages[].thumbnail\nUI 缓存"]
    Active["activePageId"]
  end

  subgraph core [core · Fabric]
    Canvas["单 canvas"]
  end

  Doc -->|"loadJSON"| Pages
  Draft -->|"loadJSON"| Pages
  Draft --> Thumb
  Pages -->|"importFromJSON 仅 active"| Canvas
  Canvas -->|"exportToJSON\n_commitActivePage"| Pages
  Pages -->|"toDocumentJSON"| Doc
  Pages -->|"toDraftJSON"| Draft
  Canvas -->|"toThumbnail"| Thumb
```

### 3.1 对外 JSON：`DesignDocument`（核心导出）

由 `store.toDocumentJSON()` / `saveAsJSON()` 产出。**不含** `schemaVersion`、`audios`；页内 **不含** `thumbnail`、`name`。

```json
{
  "width": 1080,
  "height": 1080,
  "fonts": [],
  "pages": [
    {
      "id": "NkMmT-bgA2-xxxx",
      "objects": [],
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

### 3.2 Store 内存：`Page` MST 模型

```ts
pages: Array<{
  id: string;
  name: string;           // UI
  width: number;
  height: number;
  thumbnail: string;      // dataURL 或远程 URL；可丢可重算
  data: ITemplate | null;   // 可编辑真相
}>
activePageId: string
objects: frozen[]          // 仅当前页镜像，不是多页归档
```

### 3.3 缩略图策略（2026-07-16 定稿）

**原则：`thumbnail` 是 UI 缓存，不是文档真相。**

| 场景 | 行为 |
|------|------|
| 线上 API 返回 `thumbnail` / `thumb` | `loadJSON` 直接写入 `pages[].thumbnail`（支持远程 URL） |
| 核心导出 `toDocumentJSON()` | **不导出** thumbnail |
| 本地草稿 `toDraftJSON()` | **保留** thumbnail，刷新后非当前页仍有预览 |
| 当前页编辑 | `Pages` 组件 300ms 防抖 → `refreshPageThumbnail()` |
| 非当前页且无 thumbnail | `loadJSON` 结束后 `hydrateMissingThumbnails()` 后台逐页 switchScene 补齐 |
| 用户切到某页 | `setActivePage` 前后各刷一次缩略图 |

`refreshPageThumbnail` **只能刷当前活动页**（缩略图来自当前 canvas 导出）。  
`hydrateMissingThumbnails` 在**不改变 `activePageId`** 的前提下临时 switchScene，补齐后恢复原页。

#### 当前批量补图流程

```mermaid
flowchart TD
  Start[loadJSON 已完成，Canvas 正显示 active 页] --> Remember[记录 originalId 和 originalPage.data]
  Remember --> Missing[筛选没有 thumbnail 的页面]
  Missing --> Empty{是否有缺图页面?}
  Empty -->|否| Done[结束]
  Empty -->|是| Flag[_hydratingThumbnails = true]
  Flag --> Next[取下一张缺图页面]
  Next --> Switch[临时 switchScene 到该页]
  Switch --> Shot[toThumbnail 生成 dataURL]
  Shot --> Cache[写入 page.thumbnail]
  Cache --> More{还有缺图页面?}
  More -->|是| Next
  More -->|否| Restore[switchScene 恢复 originalPage.data]
  Restore --> Sync[恢复当前页 width / height / background]
  Sync --> Clear[_hydratingThumbnails = false]
  Clear --> Done
```

这里的“不改变 `activePageId`”只代表 Store 指针不变；**Fabric Canvas 实际上会逐页清空和加载**。
因此会执行图片资源加载、history 初始化、`objects` 更新和场景事件。

#### 当前实现与正式环境建议

| 场景 | 当前可用方式 | 推荐策略 |
|------|--------------|----------|
| Demo 本地草稿 | `toDraftJSON()` 保存已生成的 base64 thumbnail | 保留；刷新后可直接恢复 |
| 正式线上 | `loadJSON()` 可读取 API 的 `thumbnail` / `thumb` | API 优先返回远程 URL |
| 页面没有缩略图 | 当前 `loadJSON()` 自动调用 `hydrateMissingThumbnails()` | 正式环境建议改为占位，切到该页后懒生成 |
| 离线导入工具 | 可批量遍历 Canvas 截图 | 显式调用 `hydrateMissingThumbnails()` |

当前代码为了保证 Demo 初次加载后立即看到完整缩略图条，会自动批量补图。正式环境页数或图片较多时，
建议将它改为**显式能力**，不要在每次 `loadJSON()` 后自动调用：

1. API 有远程 `thumb`：直接显示；
2. 没有：先显示页名占位；
3. 用户切到该页：通过 `setActivePage()` 生成；
4. 如需持久化：上传图片并由 API 返回新的远程 URL。

兼容字段：

- 页级：`thumbnail` | `thumb`
- 单页旧 JSON 根级：`thumb`（如 `old.data.json`）→ 包成 1 页时写入 active 页 thumbnail

---

## 4. 加载与兼容：`store.loadJSON`

入口：`parseDocumentInput(data)`（`document.ts`）。

### 4.0 产品心智：先分「格式」，再分「场景」

多页之后，加载逻辑必须拆成两层，不能混谈：

```text
格式层（JSON 是什么）
  单页 ITemplate          →  { objects[], width, height, thumb? }
  多页 DesignDocument     →  { pages[], activePageId, fonts, ... }

场景层（这份数据要干什么）
  工程级：打开 / 恢复 / 导入另一份工程
  模板级：用户点了左侧一张模板卡，要用「这一页」
```

#### 工程级：直接用 `loadJSON(mode)`

| 用户意图 | 调用 | 单页 JSON | 多页 JSON |
|----------|------|-----------|-----------|
| 打开 / 恢复整个工程 | `loadJSON(data)`（默认 `replace`） | 包装成 Page 1 | 整包替换 `pages[]` |
| 把另一份工程的页并进来 | `loadJSON(data, { mode: 'append' })` | 追加 1 页 | **追加全部 pages** |
| 用一份内容覆盖某页 | `loadJSON(data, { mode: 'replace-page' })` | 替换目标页 | 只取对方 active 页替换 |

```ts
await store.loadJSON(doc);                              // 打开工程
await store.loadJSON(otherDoc, { mode: 'append' });     // 导入另一份工程的全部页
await store.replacePage(pageJson, { pageId });          // 覆盖指定页
```

#### 模板级：先抽「单页模板」，再选落点

模板卡只代表用户看到的那一张图。即使 `contentUrl` 返回的是多页 JSON，模板面板也应先收敛成一页：

```ts
const template = singleTemplateFromParsedInput(parseDocumentInput(content)!) ?? content;

await store.replacePage(template); // 替换当前页（推荐）
await store.importPage(template);  // 末尾加这一页
await store.loadJSON(content);     // 整体替换工程（保留原文档全部 pages）
```

| 弹窗选项 | 产品语义 | Store 调用 |
|----------|----------|------------|
| 替换当前页（推荐） | 用这张模板覆盖当前活动页 | `replacePage(单页)` |
| 在末尾添加此模板页 | 只加「这张卡」对应的一页 | `importPage(单页)` |
| 整体替换整个工程 | 用整份 JSON 顶替当前工程 | `loadJSON(原文档, replace)` |

**边界一句话：**  
`append` 的底层语义是「工程合并」；模板面板的「加一页」必须先变成单页，再走 `importPage`。两者不能直接等同。

#### `LoadJSONOptions`

| 字段 | 默认 | 说明 |
|------|------|------|
| `mode` | `'replace'` | `replace` / `append` / `replace-page` |
| `pageId` | `activePageId` | replace-page 目标页 |
| `insertAt` | `'end'` | append 插入位置 |
| `activate` | `true` | 追加 / 替换后是否切到受影响页 |
| `mergeFonts` | `true`（非 replace） | 合并 fonts 并集 |

```mermaid
flowchart TD
  Input[JSON 输入] --> Parse[parseDocumentInput]
  Parse --> Scene{产品场景}

  Scene -->|工程：打开/恢复| R[mode=replace]
  Scene -->|工程：合并另一份文档| A[mode=append 原文档]
  Scene -->|模板：用这一页| Pick[singleTemplateFromParsedInput]
  Pick --> Choice{落点}
  Choice -->|覆盖当前页| RP[replacePage]
  Choice -->|末尾加一页| IP[importPage]
  Choice -->|整工程顶替| R2[mode=replace 原文档]
```

### 4.1 单页 → 多页（自动包装）

旧工程只有一份 Fabric JSON：

```json
{ "objects": [...], "version": "5.2.1", "width": 1920, "height": 1080, "thumb": "https://..." }
```

流程：

1. `parseDocumentInput` → `kind: 'template'`
2. `_loadTemplateData` → 灌进 canvas
3. `pages.clear()` → `ensurePagesInitialized()` → 从当前画布 export 成 **Page 1**
4. 若有 `thumb`，写入 `pages[0].thumbnail`

**不需要业务方手工改格式**，打开即变 1 页多页文档。

### 4.2 旧 `ydesign-document` 信封

```json
{
  "kind": "ydesign-document",
  "version": "1.0",
  "activeSceneId": "...",
  "scenes": [{ "id", "name", "width", "height", "data": ITemplate }]
}
```

`parseDocumentInput` 将 `scenes` 映射为 `pages`（`legacySceneToPageSnapshot` → `pageRecordFromSnapshot`），`activeSceneId` → `activePageId`。

### 4.3 多页文档加载（`mode: replace`）

1. `pages.clear()`，每页 `templateFromPageRecord`（**深拷贝**）→ `pages[].data`
2. `resolvePageThumbnail(pageRecord)` 读 `thumbnail` / `thumb`
3. 设置 `activePageId`、文档级元数据
4. 仅 active 页 `_loadTemplateData` → `importFromJSON`
5. `refreshPageThumbnail` + `hydrateMissingThumbnails`

### 4.4 真相字段与副作用

| 概念 | 真相位置 | 注意 |
|------|----------|------|
| 页内容 | `pages[].data` | 切页前必须 `_commitActivePage()` |
| 缩略图 | `pages[].thumbnail` | 只能从**当前 canvas** 导出；`append` 切页前先 `refreshPageThumbnail()` |
| 撤销栈 | `historyHandler` | 每页独立；`importFromJSON` 会 `init()`，**不能 Undo 回模板替换前整页** |
---

## 5. 切页 / 增删改 API

| API | 行为 |
|-----|------|
| `setActivePage(id)` | 提交 → 刷缩略图 → switchScene → 更新 active |
| `addPage(partial?)` | 提交 → 空白页 → 切过去 |
| `clonePage(id?)` | 提交 → **深拷贝**源 data → 新页 |
| `deletePage(id)` | ≥1 页；删当前页先切邻页再 destroy |
| `renamePage` / `movePage` | 仅 UI 元数据 |
| `refreshPageThumbnail` | 仅当前 active 页 |
| `hydrateMissingThumbnails` | 补齐所有缺失 thumbnail 的页 |

**兼容别名（deprecated）：** `scenes` / `activeSceneId` / `setActiveScene` / `addScene` 等。

### 深拷贝铁律（踩坑 #1）

`importFromJSON` 会 **mutate** `template.objects`。多页若共享引用，切页/复制会互相污染。

- `SceneHandler.importFromJSON` 入口必深拷贝
- `switchScene` / `clonePage` / `templateFromPageRecord` 全程独立快照

---

## 6. UI · `<Pages />`

文件：`packages/react-editor/src/pages/pages.tsx`

- `height: 0` + `bottom: 20px` 与 Zoom 对齐
- 缩略图：`page.thumbnail` 作 `background-image`；无则显示页名占位
- 画布变更 300ms 防抖 → `refreshPageThumbnail`

---

## 7. Demo 业务层 · `project.ts`

### 7.1 本地草稿

- Key：`localStorage['ydesign-demo-draft']`
- 写入：`toDraftJSON()`（**含 thumbnail**）
- 读取：`loadJSON(JSON.parse(draft))`
- 触发：仅 `store.on('change')` 在 `status !== 'loading'` 后防抖写入
- 无 token：`save()` 也走 `persistDraft()`

### 7.2 加载阶段不写草稿

`status === 'loading'` 时跳过 `persistDraft` / `requestSave`。  
已移除「监听 `pages.length` / `activePageId` 就写草稿」的 reaction，避免 loadJSON 阶段误写半成品。

`isOne` 仍用于跳过 import 后第一次 `objects` 噪音；`status` 离开 loading 时置 `isOne = true`。

补齐缩略图时 `store._hydratingThumbnails === true`，Project 跳过自动保存。

---

## 8. 开发过程中遇到的问题与结论

### 8.1 双 dev server 占同一端口（排查干扰最大）

**现象：** 改了 `App.tsx` 加 `console.log`，硬刷新也不打印；控制台仍显示旧的 `kind: 'template'` 路径。

**原因：** 同时存在两个 `5173` 进程（`pnpm dev:demo` + 额外 `pnpm dev`），浏览器命中旧服务。

**结论：** 不是 HMR 失效，是**连错进程**。开发时只保留一个 demo dev server。

### 8.2 `useEffect([])` 与 Fast Refresh

**现象：** 修改 `loadData()` / `firstLoad(mockData)` → `firstLoad()` 后，不刷新则行为不变。

**原因：** `useEffect([])` 只在首次挂载执行；Fast Refresh 更新组件不一定重跑 effect。

**结论：** 改启动加载逻辑后应**硬刷新**验证。

### 8.3 `persistDraft` 在加载阶段频繁触发（已修）

**现象：** `isOne=false` 已跳过 change，仍看到 `persistDraft` 写入。

**原因：** 曾用 `mobx.reaction` 监听 `pages.length` / `activePageId`，loadJSON 填页也会触发。

**修复：** 移除该 reaction；仅画布 `change` + `status !== 'loading'` 时写草稿。

### 8.4 非当前页缩略图为空（已修）

**现象：** 多页加载后，只有当前页有缩略图，其它页显示 `Page 1` 文字占位。

**原因：** `refreshPageThumbnail` 只能导出当前 canvas；`toDocumentJSON` 又不带 thumbnail。

**修复：**

- `hydrateMissingThumbnails()` 加载后补齐
- `toDraftJSON()` 本地草稿保留 thumbnail
- API / 单页 `thumb` 字段兼容

### 8.5 Demo 里 Tailwind 类名不生效

**现象：** `w-80` 等类在 demo topbar 无效。

**原因：** `@ydesign/react-editor/style.css` 只包含 react-editor 包内扫描到的 utility；demo 源码不在 `@source` 范围。

**修复：** demo 单独安装 `@tailwindcss/vite` + `src/styles/globals.css` 扫描 demo 自己的 `src/**`。

### 8.6 `workspaceId` 已移除

`createStore` 现仅 `{ key, token? }`；`getToken()` 只返回 `{ token }`。

### 8.7 删当前页画布悬空（已修）

删 active 页时必须先 `setActivePage` 到邻页，再 `destroy`，否则 canvas 仍显示已删页内容。

### 8.8 切页后撤销按钮假高亮（已修）

**现象：** 切页后撤销按钮仍可点/高亮，但点了没效果。

**原因：**

1. 切页 → `importFromJSON` → `historyHandler.init()` 清空 `undos/redos`
2. `init()` 原先**不发** `history:changed`
3. `HistoryButtons` 只靠该事件更新 `disabled`，UI 卡在切页前的 `hasUndo=true`

**修复：**

- `historyHandler.init()` 末尾 `emitStatus()`
- `HistoryButtons` 在 `activePageId` 变化时主动 `getStatus()` 兜底同步
- 顺带修正 `getStatus().hasRedo` 误读 `undos` 的问题

**当前多页 history 策略（MVP）：** 切页 = 以新页 Canvas 为基线重置栈；不跨页保留撤销。内容靠 `pages[].data` 持久，不靠 history。

### 8.9 模板面板需要“落点确认”而不是直接 loadJSON（已修）

**现象：** 左侧模板卡点击后，如果直接按旧单页时代逻辑 `store.loadJSON(content)`，多页工程里会出现“到底是整体替换、加一页、还是覆盖当前页”的歧义。

**原因：**

1. 单页时代 `loadJSON` 默认就是“整张画布替换”
2. 多页时代同一份 JSON 可能有三种合法落点：`replace` / `append` / `replace-page`
3. 用户从模板面板点击一张卡时，通常并不是在导入一个完整工程，而是在“使用这张模板页”

**修复：**

- 模板面板点击后改为弹窗确认落点
- 文案收敛为：
  - `替换当前页（推荐）`
  - `在末尾添加此模板页`
  - `整体替换整个工程`
- 说明文字明确：模板卡按**单页模板**消费，不带入模板内其他页

**设计结论：**

- `loadJSON(..., { mode })` 是底层通用文档加载 API
- `TemplatesPanel` 是具体 UI 场景，需要先做“模板页抽取”和“落点选择”
- 不应把“模板卡点击”直接等同于“导入整份工程”

### 8.10 模板替换后不能靠 Undo 回到替换前页面（当前已知限制）

**现象：** 用户参考稿定，希望“替换当前页”后还能直接 Undo 回到替换前整页。

**当前不支持，原因是底层历史模型不同：**

1. `replacePage` / `loadJSON(replace)` 最终都会走 `sceneHandler.importFromJSON`
2. `importFromJSON` 内部会 `historyHandler.init()`
3. 这会把当前页历史栈重置为“新页面导入后的基线”

所以当前语义是：

- **能撤销页面内后续编辑**
- **不能撤销“整页模板替换”本身**

如果未来要支持稿定式体验，应单独做“业务级页面快照回退”，而不是指望 `historyHandler.undo()`。

### 8.11 `append` 后旧页缩略图空白（已修）

**现象：** 选择“在末尾添加此模板页”后，切到新页成功，但前一页缩略图偶发变成空白。

**原因链：**

1. `append` 流程会先 `_commitActivePage()`，把当前画布写回旧页 `data`
2. 然后把新页插入 `pages[]`
3. 再 `setActivePage(newId)` 切到新页
4. 旧页缩略图若没在切走前稳定刷新，就可能保留空值或旧值

关键点在于：**页内容真相在 `pages[].data`，缩略图真相在当前 canvas 导出。**  
一旦 `switchScene` 完成，旧页对应的 canvas 现场就没了，因此必须在切页前先把旧页 thumbnail 锁定下来。

**修复：**

在 `_loadJSONAppend` 里、`setActivePage(targetId)` 之前，显式补一轮：

```ts
yield self.refreshPageThumbnail();
```

这样时序就变成：

1. 提交旧页 `data`
2. 刷旧页 `thumbnail`
3. 追加新页
4. 切到新页
5. 刷新新页 `thumbnail`

**结论：** `data` 提交和 `thumbnail` 刷新是两条并行但不能混淆的链路；只写回 `pages[].data` 并不等于缩略图已更新。

---

## 9. 数据形态演进 · 切页保存 · 历史分层（产品定稿）

### 9.1 数据只会有两种「入口形态」，持久化只有一种

| 阶段 | 形态 | 例子 |
|------|------|------|
| 上游导入 | 常为**单页** `ITemplate` | PSD 解析结果、旧模板 JSON |
| 编辑器内 / 落盘 | **永远是多页** `DesignDocument` | `toDocumentJSON()` / `toDraftJSON()` |

```text
PSD / 旧模板 JSON（单页 objects[]）
        │ loadJSON / importPage / replacePage
        ▼
store.pages[] + activePageId（内存真相）
        │ toDocumentJSON / toDraftJSON
        ▼
多页 DesignDocument（唯一持久化格式）
```

产品含义：

- **解析侧**可以继续吐单页；不必在 PSD 管线里硬造 `pages[]`
- **编辑器侧**打开后立刻包成至少 1 页；之后增删页都在 `pages[]` 上操作
- **保存 / 草稿 / 下载**只认多页文档；不要再把 `toJSON()`（仅当前画布）当工程文件

### 9.2 切页应不应该「保存」？——分两层答

| 时机 | 答案 | 实现 |
|------|------|------|
| 切页**进行中** | **不保存** | `_switchingPage` / `_hydratingThumbnails` 挡住 `store.on('change')` |
| 切页**结束后** | **要落盘** | Demo `project.ts` reaction：切页结束或 `pageCount` 变化 → `schedulePersistDraft` + `requestSave` |

内容侧：旧页在切走前已经 `_commitActivePage()`，页内容不会丢。  
元数据侧：结束后落盘才能保住新的 `activePageId`（刷新后停在正确页）。

### 9.3 撤销 / 重做：统一时间线（已实现）

**核心原则：按操作发生顺序交错压栈，撤销按时间倒序（后发生的先撤）。**  
禁止「文档栈永远优先于画布栈」——那会把「删页后再改字」撤成「先恢复删页」。

```text
store.undo() / store.redo()          ← 工具栏、快捷键只走这里
        │
        └─ 弹 _historyUndos 栈顶（时间线）
              ├─ kind: 'canvas' + pageId
              │     若非当前页 → 先 setActivePage（还原该页画布栈缓存）
              │     → HistoryHandler.undo（页内 objects）
              └─ kind: 'document' → 恢复 pages[] + activePageId 快照
                    → 再还原 active 页的画布栈缓存
```

| 操作 | 进时间线？ | Undo 行为 |
|------|------------|-----------|
| 拖文字、改颜色、删图层 | ✅ `canvas` + `pageId` | 回退该页 objects（可跨页切回） |
| 新增 / 复制 / 删除 / 移动页 | ✅ `document` 快照 | 整表换回操作前 `pages[]`；恢复页后**保留**删页前的页内 Undo |
| 模板 importPage / replacePage | ✅ `document` | 同上 |
| 仅切页（setActivePage） | ❌ 不压栈；**缓存**离开页的画布栈，**不剥**其它页的 canvas 标记 | 目标页 `history.init` 后尝试还原缓存 |
| loadJSON(replace) 打开工程 | 清空整条时间线 + 按页缓存 | 不当作可撤销操作 |

**经典用例：**

1. 删页 → 在上一页改字 → Undo **先撤改字**，再 Undo 才恢复被删页。  
2. 当前页改字/删图 → 删当前页 → Undo 恢复该页 → **仍可继续 Undo** 恢复删图前的内容。

**统一按钮状态：** `store.hasUndo` / `store.hasRedo` = 时间线 undos / redos 非空。

**代码锚点：**

| 路径 | 职责 |
|------|------|
| `editor-store/src/document-history.ts` | `UnifiedHistoryItem`、压栈、按页剥标记、上限 50 |
| `editor-store/src/store.ts` | `_pageHistoryCache`、`_pushDocumentHistory`、`undo` |
| `react-editor/.../history-buttons.tsx` | `store.undo()` + `store.hasUndo` |
| `core/.../HistoryHandler.ts` | `exportStacks` / `importStacks`；页内真实数据 |

### 9.4 落地顺序

| 优先级 | 项 | 状态 |
|--------|----|------|
| P0 | 切页结束后显式落盘草稿（含 `activePageId`） | ✅ Demo Project |
| P0 | 文档写清：单页入口 → 多页落盘；切页中不写、切完再写 | ✅ §9 |
| P1 | Document History：add / clone / delete / move / import / replace | ✅ |
| P1 | Undo 统一时间线（按发生顺序，非文档优先） | ✅ |
| P1 | 按页缓存画布栈：删页恢复后仍可撤页内操作 | ✅ |

---

## 10. 验收清单（MVP）

- [x] 可添加 ≥2 页并来回切换，内容与背景不丢
- [x] `loadJSON(多页 DesignDocument)` 恢复页数与当前页
- [x] 单页旧 JSON / 根级 `thumb` 自动包成 1 页
- [x] 旧 `ydesign-document` + `scenes` 可读
- [x] `<Pages />` 缩略图、高亮、新建、复制、删除
- [x] 非当前页可通过 API thumb / hydrate / 本地草稿恢复缩略图
- [x] 切页不泄漏选区；history 按页重置
- [x] 切页时若正在裁剪图片，自动取消裁剪并恢复源图（`@ydesign/core@0.4.1`+）
- [x] 深拷贝隔离，复制页不污染源页
- [x] Demo 本地草稿刷新可恢复（含 thumbnail 缓存）
- [x] 下载 JSON 无 `schemaVersion` / `audios` / 页内 thumbnail
- [x] 切页结束后落盘 `activePageId`（P0）
- [x] 按页缓存画布栈：改字后删页 → Undo 恢复页后仍可继续 Undo 页内操作（P1）

---

## 11. 后续（未做）

| 阶段 | 内容 |
|------|------|
| M4 | 跨页剪贴板；缩略图条拖拽排序 |
| M5 | 多页 PDF / 逐页 PNG zip；对接 `@ydesign/core/node` |

---

## 12. 相关代码锚点

| 路径 | 说明 |
|------|------|
| `packages/core/src/handlers/SceneHandler.ts` | 引擎切页 / 导入导出 / 缩略图 |
| `packages/core/src/handlers/HistoryHandler.ts` | **页内**画布历史（非文档结构） |
| `packages/editor-store/src/document.ts` | `DesignDocument`、parse / 转换 / thumb 兼容 |
| `packages/editor-store/src/document-history.ts` | 文档级历史快照与压栈 |
| `packages/editor-store/src/store.ts` | pages API、`loadJSON` mode、`undo`/`redo` 统一入口 |
| `packages/react-editor/src/pages/pages.tsx` | Pages UI |
| `packages/react-editor/src/toolbar/history-buttons.tsx` | 统一撤销按钮 |
| `packages/react-editor/src/side-panel/templates-panel.tsx` | 模板落点弹窗、单页模板抽取 |
| `docs/architecture/project-status.md` | 项目进度、npm 版本、发版流程 |
| `apps/demo/src/App.tsx` | 挂载 `<Pages />`、启动加载 |
| `apps/demo/src/project.ts` | 本地草稿、切页结束后落盘 |
| `apps/demo/src/styles/globals.css` | Demo 独立 Tailwind |
| `apps/demo/src/topbar/download-button.tsx` | 下载 JSON |
| `apps/docs/docs/store-api/scenes.md` | 对外说明 |

---

## 13. 包边界（必须遵守）

1. **`core` 不感知 React UI** — 不 import `pages/`。
2. **真相在 `pages[].data`** — `thumbnail` 是缓存，可丢可重算。
3. **不要为多页克隆多份 Editor** — 单 canvas。
4. **业务持久化用 `toDocumentJSON()`** — 本地草稿可用 `toDraftJSON()`。
5. **Polotno 只参考 UI 样式** — 不照搬 Page 元素模型与时间轴。
6. **页内历史在 core；页结构历史在 store** — 统一入口 `store.undo` / `store.redo`。
