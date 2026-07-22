# 多页模式（Multi-Page / Pages）实现说明

> 状态：**✅ Implemented（多页 MVP + 统一时间线历史已完成）**  
> 决策日期：2026-07-15 · 功能完成：2026-07-17 · 历史定稿：2026-07-22  
> 关联：[product-boundaries.md](./product-boundaries.md)、公开文档 [scenes · 多页场景](../../apps/docs/docs/store-api/scenes.md)  
> UI 参考：Polotno `PagesTimeline` **无动画多页条**样式（仅样式；渲染与数据模型独立，底层为 Fabric.js）

---

## 逻辑关系总览（必读）

这一节是整份文档的**心智模型**。后面章节都是对这里的展开。新人 / 协作者先读完本节再改代码。

### A. 一句话

**多页 = 多份页面 JSON 的编排，不是多套 Fabric Canvas。**  
一个 `store`、一个 `Editor`、一张画布；切页 = 提交当前页 → 深拷贝热加载目标页。

### B. 四层职责（谁管什么）

```text
┌─────────────────────────────────────────────────────────────┐
│  UI（react-editor）                                          │
│  <Pages /> 缩略图条 · TemplatesPanel 落点弹窗 · HistoryButtons │
└───────────────────────────┬─────────────────────────────────┘
                            │ 只调 store API
┌───────────────────────────▼─────────────────────────────────┐
│  状态（editor-store）                                        │
│  pages[] + activePageId     ← 多页内容真相                    │
│  loadJSON / importPage / replacePage / setActivePage …       │
│  统一时间线 _historyUndos    ← store.undo / redo 唯一入口      │
│  _pageHistoryCache[pageId]  ← 离开页时缓存的画布栈             │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│  文档模型（document.ts / document-history.ts）                 │
│  DesignDocument ↔ PageSnapshot ↔ ITemplate                   │
│  UnifiedHistoryItem = document 快照 | canvas+pageId 标记       │
└───────────────────────────┬─────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────┐
│  引擎（core）                                                 │
│  SceneHandler：export / import / switchScene / thumbnail       │
│  HistoryHandler：页内 undos/redos（exportStacks/importStacks） │
└─────────────────────────────────────────────────────────────┘
```

| 问题 | 答案 |
|------|------|
| 页内容存在哪？ | `store.pages[i].data`（ITemplate），**不是** `store.objects`（objects 只是当前页镜像） |
| 缩略图是真相吗？ | **否**，`pages[i].thumbnail` 是 UI 缓存，可丢可重算 |
| 工程文件长什么样？ | 永远是多页 `DesignDocument`（`toDocumentJSON`）；上游可先给单页 JSON |
| 谁负责撤销？ | **只走 `store.undo()` / `store.redo()`**，不要直接 `historyHandler.undo()` |

### C. 数据流：入口可以是单页，落盘永远是多页

```text
PSD / 旧模板 / 单页 objects[]          多页 DesignDocument
              \                        /
               \                      /
                ▼                    ▼
            parseDocumentInput → pages[] + activePageId
                        │
          ┌─────────────┼─────────────┐
          ▼             ▼             ▼
     当前画布      pages[].data    pages[].thumbnail
   (仅 active)    （可编辑真相）      （UI 缓存）
          │             ▲
          └─ commit ────┘
                        │
                        ▼
              toDocumentJSON() / toDraftJSON()
              （业务落盘 / Demo 草稿）
```

### D. 加载要分两层：格式 × 场景

不要把「JSON 长什么样」和「用户想干什么」混成一次 `loadJSON`。

| 格式 | 含义 |
|------|------|
| 单页 `ITemplate` | `{ objects[], width, height, thumb? }` |
| 多页 `DesignDocument` | `{ pages[], activePageId, fonts, … }` |

| 场景 | 正确做法 |
|------|----------|
| 打开 / 恢复工程 | `loadJSON(doc)` 默认 `replace` |
| 合并另一份多页工程 | `loadJSON(doc, { mode: 'append' })` → **追加全部 pages** |
| 模板卡「用这一页」 | 先 `singleTemplateFromParsedInput` → `replacePage` / `importPage` |
| 模板卡「整工程顶替」 | `loadJSON(原文档)`，保留其全部 pages |

**口令：`append` = 工程合并；模板「加一页」= 先抽单页再 `importPage`。两者不能直接等同。**

### E. 切页事务（顺序不能乱）

```text
setActivePage(targetId)
  1. _commitActivePage()          // 当前画布 → pages[active].data
  2. refreshPageThumbnail()       // 离开页缩略图（必须在 switch 前）
  3. _savePageHistoryCache(from)  // 缓存离开页的画布撤销栈
  4. switchScene(deepClone(data)) // 热加载；内部 history.init()
  5. 更新 activePageId / 尺寸 / 背景
  6. refreshPageThumbnail()       // 进入页缩略图
  7. _restorePageHistoryCache(to) // 还原目标页曾缓存的栈（若有）
```

若先切页再 commit，导出的是目标页 Canvas，**上一页最后一次编辑会丢**。

### F. 「保存」也分两层

| 时机 | 要不要写磁盘/草稿 | 原因 |
|------|-------------------|------|
| 切页**进行中** | **不写** | `_switchingPage` / `_hydratingThumbnails` 挡住 `change`，避免半成品 |
| 切页**结束后** | **要写** | 落盘新的 `activePageId`；内容侧靠步骤 1 的 commit 已进内存 |

Demo：`apps/demo/src/project.ts` 在切页结束 / `pageCount` 变化后 `schedulePersistDraft` + `requestSave`。

### G. 撤销：统一时间线（不是「文档优先」）

历史上踩过两个坑，定稿语义如下：

1. **不能**「文档栈永远优先于画布栈」→ 否则：删页 → 改字 → Undo 会先恢复删页。  
2. **不能**在切页时把时间线上的 `canvas` 标记全剥掉且不缓存栈 → 否则：改字 → 删页 → Undo 恢复页后，页内操作无法再撤。

```text
时间线（后发生的在栈顶，Undo 先弹栈顶）

  [ canvas@页A, canvas@页A, document(删页), canvas@页B, … ]
       │              │            │              │
     改字/删图      再改字        页结构操作      另一页编辑

store.undo()
  ├─ 栈顶 canvas  → 若 pageId≠当前页则先切页并还原缓存 → HistoryHandler.undo
  └─ 栈顶 document → 整表恢复 pages[] + activePageId → 再还原该页画布缓存
```

| 操作 | 进时间线？ | 说明 |
|------|-----------|------|
| 拖移 / 改字 / 删图层 | ✅ `{ kind:'canvas', pageId }` | 真实 undos 在 HistoryHandler；离开页时进 `_pageHistoryCache` |
| 增/删/复制/移动页、importPage、replacePage | ✅ `{ kind:'document', entry }` | entry 含操作前整表 `pages[]` 快照 |
| 仅切页 | ❌ | 只做缓存交换，不压栈 |
| `loadJSON(replace)` 打开工程 | 清空时间线 + 缓存 | 不当作可撤销操作 |

**经典验收路径：**

1. 删页 → 在上一页改字 → Undo 先撤改字，再 Undo 才恢复被删页。  
2. 当前页改字/删图 → 删当前页 → Undo 恢复该页 → **仍可继续 Undo** 回到改之前。

### H. 关系对照表（怕混淆时看这里）

| 概念 A | 概念 B | 关系 |
|--------|--------|------|
| `pages[].data` | Fabric Canvas | 一对多归档 vs 当前唯一热页；靠 commit / switchScene 同步 |
| `toJSON()` | `toDocumentJSON()` | 仅当前画布 vs **整份多页工程**（业务请用后者） |
| `toDocumentJSON()` | `toDraftJSON()` | 正式导出无 thumbnail vs Demo 草稿保留 thumbnail |
| `loadJSON append` | `importPage` | 工程合并（可多页）vs 模板加**一**页（先抽单页） |
| `HistoryHandler` | `_historyUndos` | 页内真实栈 vs 跨页统一时间线（canvas 项只是指针） |
| `_pageHistoryCache` | 切页 | 离开时存、进入时还；让「删页再恢复」仍能撤页内操作 |
| 工具栏撤销 | `historyHandler.undo` | **禁止直连**；必须 `store.undo()` |
| `pages[].data` | `pages[].thumbnail` | **内容真相** vs **UI 预览**；两条独立管线（见 §J） |
| `refreshPageThumbnail` | `toThumbnail()` | 只能从**当前 canvas**导出；且 canvas 必须正在显示 active 页 |

### J. 页内容 · 缩略图 · 保存（三条线，别混）

多页里最容易混的是这三件事——其实各管各的，只有**切页**时有时序要求：

```text
                    ┌─────────────────────────────────────┐
  用户改画布 ────────►│ pages[active].data  ← 内容真相      │◄── _commitActivePage / exportToJSON
                    └─────────────────────────────────────┘
                                        ▲
                    切页前必须先 commit │
                                        │
                    ┌─────────────────────────────────────┐
  当前 canvas ─────►│ pages[i].thumbnail ← UI 缓存         │◄── toThumbnail（仅 active 页）
                    └─────────────────────────────────────┘
                                        ▲
              必须在 switchScene 之前刷 │  过渡态禁止刷（见下）
                                        │
                    ┌─────────────────────────────────────┐
  store 变更 ──────►│ toDraftJSON / 远程 save             │◄── Demo project.ts
                    └─────────────────────────────────────┘
                          切页进行中不写；结束后写 activePageId
```

**三条铁律：**

1. **内容**：`pages[].data` 只在 `_commitActivePage()` 时从 canvas 写入；切页 / 增删页 / 落盘前都要先 commit 当前 active 页。  
2. **缩略图**：`pages[].thumbnail` 只能从**此刻 canvas 上正在显示的那一页**导出；`refreshPageThumbnail()` 要求 `pageId === activePageId`。  
3. **保存**：Demo 在 `_switchingPage` / `_hydratingThumbnails` 期间跳过草稿；**切页结束后**再落盘（保住新 `activePageId`）。

**为什么「末尾加模板」会清空上一页缩略图？（已修）**

根因不是 append 本身，而是 **canvas 与 activePageId 短暂不一致**：

| 阶段 | canvas 显示 | activePageId | 若此时 toThumbnail → |
|------|-------------|--------------|----------------------|
| 切页前 | 离开页 ✅ | 离开页 ✅ | 正确写入离开页 thumb |
| switchScene 中 | 清空 / 加载中 ❌ | 仍是离开页 | **空白图写进离开页** ← bug |
| 切页后 | 新页 ✅ | 新页 ✅ | 正确写入新页 thumb |

**防护（三处一起才稳）：**

| 位置 | 规则 |
|------|------|
| `store.refreshPageThumbnail` | `_switchingPage` / `_hydratingThumbnails` 时默认 **no-op**（内部 `force: true` 除外） |
| `store.setActivePage` / `_loadJSONAppend` | **switch 前**刷离开页 + **备份** thumb；切完后若被清空则恢复 |
| `Pages` 防抖 | 过渡态不调度；**不监听** `scene:changed`（切页由 store 负责） |

**典型操作时序（importPage / 末尾加模板）：**

```text
importPage
  → _commitActivePage()           // 内容进 pages[active].data
  → 插入新页到 pages[]
  → refreshPageThumbnail()        // canvas 仍是旧页 → 刷旧页 thumb
  → 备份 leavingThumb
  → setActivePage(新页)
       → refreshPageThumbnail()   // 仍在新页 switch 前
       → _switchingPage = true
       → switchScene(新页)
       → refreshPageThumbnail(force)  // 刷新页 thumb
       → 若 leavingThumb 被误清空 → 恢复备份
  → _switchingPage = false
```

**一句话记：** 内容靠 commit，缩略图靠「canvas 与 active 对齐时」导出，保存靠「切页事务结束后再写」。

### I. 包边界（改代码红线）

1. `core` 不感知 React / Pages UI。  
2. 不要为多页克隆多份 `Editor`。  
3. 深拷贝铁律：`importFromJSON` 会 mutate objects；页与页之间禁止共享引用。  
4. 业务持久化用 `toDocumentJSON()`；草稿可用 `toDraftJSON()`。  
5. 页内历史在 core，页结构 + 时间线在 store；对外统一 `store.undo` / `redo`。

---

## 0. 完成状态与验证范围

当前编辑器已经正式具备多页能力：

- 多页文档加载与导出；旧单页 JSON 自动包装成 Page 1
- 新建、复制、删除、切换页面；当前页提交与深拷贝隔离
- 页面缩略图、远程 `thumb` / `thumbnail` 兼容；Demo 本地多页草稿
- 切页进行中不自动保存，结束后落盘（含 `activePageId`）
- **统一时间线撤销**：页结构与页内编辑按发生顺序交错；按页缓存画布栈

2026-07-17 / 07-22 验证：

- `@ydesign/core` / `editor-store` / `react-editor` / `apps/demo` 构建与主流程人工验收通过
- 历史相关：删页后再编辑、改字后删页再恢复，两条路径均可继续 Undo

目前没有专门的多页自动化测试，“功能完成”代表 **MVP + 历史定稿与构建验证完成**，不等于所有极端组合均已自动证明。后续重点回归：

- 大量页面 / 大图下的加载与缩略图性能
- 图片跨域失败时的缩略图降级
- 快速连续切页与保存定时器竞争
- 多页 PDF / ZIP、跨页剪贴板等后续能力

---

## 1. 一句话结论

见上文 **§逻辑关系总览 · A/B**。分层职责表：

| 层 | 包 | 职责 |
|----|-----|------|
| **引擎** | `@ydesign/core` · `SceneHandler` / `HistoryHandler` | 切页导入导出、缩略图、页内历史栈 |
| **状态** | `@ydesign/editor-store` | `pages[]` / CRUD / `loadJSON` / 统一时间线 / 按页缓存 |
| **文档模型** | `editor-store/src/document.ts` | `DesignDocument` ↔ 内存快照 ↔ Fabric `ITemplate` |
| **UI** | `@ydesign/react-editor/pages` 等 | `<Pages />`、模板落点、HistoryButtons |
| **Demo** | `apps/demo` | 草稿、切页结束后落盘、Download |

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

完整顺序见 **§逻辑关系总览 · E**。摘要：

1. `_commitActivePage()` — 当前画布 → `pages[active].data`
2. `refreshPageThumbnail()` — 离开页缩略图（必须在 switch 前）
3. `_savePageHistoryCache(fromId)` — 缓存离开页画布撤销栈
4. `switchScene(deepClone(target.data))` — 热加载目标页（内部 `history.init`）
5. 更新 `activePageId` / `width` / `height` / `backgroundColor`
6. `refreshPageThumbnail()` — 进入页缩略图
7. `_restorePageHistoryCache(toId)` — 还原目标页曾缓存的栈（若有）

```mermaid
sequenceDiagram
  actor User as 用户
  participant UI as Pages UI
  participant Store as editor-store
  participant Scene as SceneHandler
  participant Hist as HistoryHandler
  participant Canvas as Fabric Canvas

  User->>UI: 点击目标页
  UI->>Store: setActivePage(targetId)
  Store->>Scene: exportToJSON()
  Scene-->>Store: 当前页 ITemplate
  Store->>Store: 写回 pages[activePageId].data
  Store->>Scene: toThumbnail()
  Scene-->>Store: 离开页 thumbnail
  Store->>Hist: exportStacks()
  Store->>Store: _pageHistoryCache[fromId]
  Store->>Store: 清空 selectedElementsIds
  Store->>Scene: switchScene(deepClone(target.data))
  Scene->>Canvas: clear + loadFromJSON
  Scene->>Hist: init()
  Canvas-->>Scene: 新 workarea
  Scene-->>Store: workarea
  Store->>Store: 更新 activePageId / width / height / background
  Store->>Scene: toThumbnail()
  Scene-->>Store: 进入页 thumbnail
  Store->>Hist: importStacks(cache[toId]?)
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

### 3.3 缩略图策略（定稿 + 切页防护 2026-07-22）

**原则：`thumbnail` 是 UI 缓存，不是文档真相。** 完整三条线关系见 **§逻辑关系总览 · J**。

| 场景 | 行为 |
|------|------|
| 线上 API 返回 `thumbnail` / `thumb` | `loadJSON` 直接写入 `pages[].thumbnail`（支持远程 URL） |
| 核心导出 `toDocumentJSON()` | **不导出** thumbnail |
| 本地草稿 `toDraftJSON()` | **保留** thumbnail，刷新后非当前页仍有预览 |
| 当前页编辑 | `Pages` 300ms 防抖 → `refreshPageThumbnail()`（**非**切页 / hydrate 中） |
| 切页 / importPage / append | store 在 **switchScene 前**刷离开页；过渡态 UI 防抖不写 |
| 非当前页且无 thumbnail | `hydrateMissingThumbnails()`（`_hydratingThumbnails` 期间 UI 也不防抖刷） |
| 用户切到某页 | `setActivePage`：离开页 thumb → switch → 进入页 thumb |

**硬约束：**

- `refreshPageThumbnail` **只能刷 `pageId === activePageId`**，且 canvas 必须正在显示该页。  
- `_switchingPage` / `_hydratingThumbnails` 为 true 时，外部调用一律 no-op。  
- **禁止**在 `scene:changed` 上防抖刷缩略图（切页已由 `setActivePage` / `_loadJSONAppend` 负责）。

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
| 统一撤销 | `_historyUndos` + `_pageHistoryCache` | 工具栏走 `store.undo()`；详见 §逻辑关系总览 · G / §9.3 |
| 页内栈 | `HistoryHandler` | `switchScene` → `init()`；离开页前 `exportStacks` 进按页缓存 |
---

## 5. 切页 / 增删改 API

| API | 行为 |
|-----|------|
| `setActivePage(id)` | commit → 刷离开页缩略图 → 缓存画布栈 → switchScene → 更新 active → 刷进入页缩略图 → 还原目标页栈 |
| `addPage(partial?)` | 压 document 历史 → 空白页 → 切过去 |
| `clonePage(id?)` | 压 document 历史 → **深拷贝**源 data → 新页 |
| `deletePage(id)` | 压 document 历史；≥1 页；删当前页先切邻页再 destroy |
| `renamePage` / `movePage` | 元数据；`movePage` 进 document 历史 |
| `importPage` / `replacePage` | 压 document 历史；模板落点见 §4.0 |
| `undo` / `redo` | 统一时间线入口（§9.3） |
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

### 8.8 切页后撤销按钮假高亮（已修）→ 现已演进为按页缓存

**原现象：** 切页后撤销按钮仍可点/高亮，但点了没效果。

**原原因：** `historyHandler.init()` 不清空 UI 镜像；且早期 MVP「切页即丢弃页内栈」。

**演进后的定稿（2026-07-22）：**

- `init()` 末尾 `emitStatus()`；`HistoryButtons` 切页时兜底同步
- **离开页**时 `_savePageHistoryCache`；**进入页**时 `_restorePageHistoryCache`
- 统一时间线保留带 `pageId` 的 `canvas` 标记，切页**不再**整表剥掉
- 工具栏只读 `store.hasUndo` / 只调 `store.undo()`

详见 §逻辑关系总览 · G。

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

### 8.10 模板替换 / 删页与 Undo（已用 Document History 解决）

**原限制：** 早期只靠 `HistoryHandler`，`importFromJSON` → `init()` 后无法撤「整页替换」。

**现行为（2026-07-22）：**

- `replacePage` / `importPage` / `deletePage` / `addPage` / `clonePage` / `movePage` 在操作前 `_pushDocumentHistory`，压入整表 `pages[]` 快照
- `store.undo()` 按时间线可恢复替换前 / 删除前的页面结构
- 若替换/删页前还有页内编辑，时间线上的 `canvas` 标记 + `_pageHistoryCache` 使恢复页后仍可继续撤改字

仍须注意：

- 打开工程的 `loadJSON(replace)` **清空**时间线，不当作可撤销操作
- 不要绕过 `store.undo` 直接调 `historyHandler.undo`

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

完整心智模型见文首 **§逻辑关系总览 · G / H**。此处只保留实现锚点与验收用例。

**核心原则：按操作发生顺序交错压栈，撤销按时间倒序。**  
禁止「文档栈永远优先」；切页须缓存画布栈，不能剥光其它页的 `canvas` 标记。

```text
store.undo() / store.redo()
  └─ 弹 _historyUndos / _historyRedos 栈顶
        ├─ canvas + pageId →（必要时切页并还原缓存）→ HistoryHandler.undo/redo
        └─ document        → 恢复 pages[] 快照 → 还原 active 页缓存
```

**经典验收：**

1. 删页 → 上一页改字 → Undo 先撤改字，再 Undo 恢复删页。  
2. 当前页改字 → 删当前页 → Undo 恢复页 → 仍可 Undo 改字。

| 路径 | 职责 |
|------|------|
| `editor-store/src/document-history.ts` | `UnifiedHistoryItem`、压栈、按页剥标记 |
| `editor-store/src/store.ts` | `_pageHistoryCache`、`undo` / `redo` |
| `react-editor/.../history-buttons.tsx` | 只调 `store.undo` |
| `core/.../HistoryHandler.ts` | `exportStacks` / `importStacks` |

### 9.4 落地顺序

| 优先级 | 项 | 状态 |
|--------|----|------|
| P0 | 切页结束后显式落盘草稿（含 `activePageId`） | ✅ |
| P0 | 单页入口 → 多页落盘；切页中不写、切完再写 | ✅ |
| P1 | Document History + 统一时间线 + 按页画布栈缓存 | ✅ |
| — | 文首「逻辑关系总览」作为协作必读 | ✅ |

---

## 10. 验收清单（MVP）

- [x] 可添加 ≥2 页并来回切换，内容与背景不丢
- [x] `loadJSON(多页 DesignDocument)` 恢复页数与当前页
- [x] 单页旧 JSON / 根级 `thumb` 自动包成 1 页
- [x] 旧 `ydesign-document` + `scenes` 可读
- [x] `<Pages />` 缩略图、高亮、新建、复制、删除
- [x] 非当前页可通过 API thumb / hydrate / 本地草稿恢复缩略图
- [x] 切页不泄漏选区；离开页缓存画布栈、进入页还原（统一时间线）
- [x] 切页时若正在裁剪图片，自动取消裁剪并恢复源图（`@ydesign/core@0.4.1`+）
- [x] 深拷贝隔离，复制页不污染源页
- [x] Demo 本地草稿刷新可恢复（含 thumbnail 缓存）
- [x] 下载 JSON 无 `schemaVersion` / `audios` / 页内 thumbnail
- [x] 切页结束后落盘 `activePageId`（P0）
- [x] 统一时间线 + 按页缓存：删页/改字交错 Undo；改字后删页恢复后仍可撤页内操作
- [x] 文首「逻辑关系总览」可供协作阅读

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
