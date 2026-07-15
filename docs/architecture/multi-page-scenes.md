# 多页模式（Multi-Scene / Pages）规划 (RFC)

> 状态：**Draft（已立项，未开工）**  
> 决策日期：2026-07-15  
> 关联：[product-boundaries.md](./product-boundaries.md)、公开文档 [scenes · 多页场景](../../apps/docs/docs/store-api/scenes.md)  
> UI 参考：同类编辑器底部 Pages 缩略图条（Polotno `PagesTimeline` 形态，实现用我们自己的 `@ydesign/react-editor/pages`）

---

## 1. 一句话结论

**多页 = 多份 Scene JSON 的编排，不是多套 Fabric Canvas。**  
画布仍保持「一 store / 一 canvas」；切换页 = 序列化当前页 → 热加载目标页。

分层职责：

| 层 | 包 | 职责 |
|----|-----|------|
| **引擎** | `@ydesign/core` · `SceneHandler` | 单页 import/export；多页时提供「当前画布 ↔ Scene JSON」可靠往返；发出 `scene:changed` 等事件 |
| **状态** | `@ydesign/editor-store`（现仍部分在 react-editor） | `scenes[]` / `activeSceneId` / CRUD / 拖拽排序；`toJSON`/`loadJSON` 支持多页信封格式 |
| **UI** | `@ydesign/react-editor` · `pages/` | 底部 Pages 条：缩略图、加减页、切换、可选删除/重排 |

现状：`SceneHandler.importFromJSON` 已有；`pages/pages.tsx` 仅为占位；**尚无** `store.scenes`。

---

## 2. 产品形态（对标体验）

底部横切栏（非 SidePanel）：

- 标题「Pages」
- 横向缩略图列表（当前页高亮边框）
- 「+」新建空白页（默认继承当前页尺寸）
- （可选）删除、克隆、拖拽排序
- 与 Zoom 控件可同排，但不绑死同一组件

**非目标（首期）**：多 canvas 并行渲染、跨页时间轴动画、每页独立撤回栈以外的复杂协同。

---

## 3. 数据模型

### 3.1 单页（现状，保持兼容）

实质为一份 Fabric 工作区 JSON（可经 `store.toJSON()` / `loadJSON()`）。

### 3.2 多页信封（规划）

```json
{
  "version": "1.0",
  "kind": "ydesign-document",
  "activeSceneId": "scene-1",
  "scenes": [
    {
      "id": "scene-1",
      "name": "封面",
      "width": 1080,
      "height": 1080,
      "thumbnail": "data:image/png;base64,...",
      "data": { "version": "6.x", "objects": [], "background": "#ffffff" }
    }
  ],
  "fonts": []
}
```

兼容策略：

- 无 `scenes` → 视为单页（当前行为）
- 有 `scenes` → 加载 `activeSceneId` 对应 `data`
- 单页导出路径默认不变；多页用 `store.toDocumentJSON()`（命名可定）或 `toJSON({ multiPage: true })`

---

## 4. 分阶段交付

### M0 · 契约与占位（文档 / stub）✅ 本 RFC

- 写清分层与 API 草约；公开 docs / roadmap 指向本文件
- `Pages` 组件保持可挂载占位，避免错误接 Polotno API

### M1 · Core（`SceneHandler`）

| 项 | 说明 |
|----|------|
| `exportToJSON()` | 从当前 canvas 抽出可再导入的 `ITemplate`（含 workarea / 背景 / 对象） |
| 切页事务 | `commitCurrent()` → `loadScene(json)`：保存当前、清选区、import、auto、history 策略（见下） |
| 缩略图 | 可选 `toThumbnail({ multiplier })`（低倍 `toDataURL`），供 UI 刷新 |
| 事件 | `scene:willChange` / `scene:changed`（payload：`fromId` / `toId`） |

**历史策略（建议首期）：** 每页独立 history；切页时 `historyHandler.init()`（与今日 `importFromJSON` 一致），避免跨页 undo 语义混乱。M4+ 再评估「全局 undo」。

### M2 · Store API

```ts
store.scenes                    // readonly 列表（含 thumbnail / name）
store.activeSceneId
store.addScene(partial?)
store.cloneScene(id?)
store.deleteScene(id)           // 至少保留 1 页
store.moveScene(from, to)
await store.setActiveScene(id)  // 内部走 SceneHandler 切页事务
store.renameScene(id, name)
```

`loadJSON` / `toJSON`：识别多页信封；单页路径零破坏。

### M3 · UI · `@ydesign/react-editor/pages`

- `<Pages store={store} />`：缩略图时间轴 + 增删改切
- 订阅 `store.scenes` / `activeSceneId`（`observer`）
- 切页后异步刷新当前缩略图（防抖）
- 与 Workspace / Zoom 布局约定：默认贴画布底部，允许业务自排

### M4 · 体验增强

- 跨页剪贴板（复制元素 → 切页 → 粘贴）
- 拖拽排序的可访问性与移动端

### M5 · 导出

- 多页 PDF / 逐页 PNG zip
- 可与 `@ydesign/core/node` 批处理对接（见 v0.2 Phase 5）

---

## 5. 包边界（必须遵守）

1. **`core` 不感知 React UI** — 不 import `pages/`。  
2. **缩略图不是真相** — 真相在 `scenes[].data`；缩略图可丢可重算。  
3. **不要为多页克隆多份 Editor** — 保持单 canvas，降低内存与事件复杂度。  
4. **业务面板（模板中心）** 仍用 `loadJSON`；多页模板 = 直接喂信封 JSON。  
5. **Polotno `Page` 类模型不照搬** — 我们用 Scene JSON 列表，避免第二套元素模型。

---

## 6. 验收标准（MVP = M1–M3）

- [ ] 可添加 ≥2 页并来回切换，内容与背景不丢  
- [ ] 刷新后 `loadJSON(多页信封)` 恢复页数与当前页  
- [ ] 单页旧 JSON 仍能打开  
- [ ] `<Pages />` 显示缩略图高亮与新增  
- [ ] 切页不泄漏上一页选区；history 不跨页误 undo  

---

## 7. 排期建议（插队优先级）

相对 AI / node 轨道：**独立主线**，不阻塞 AI Demo；与「默认 Section 收缩」可并行。

| 窗口 | 内容 |
|------|------|
| 文档周期 | 本 RFC + 公开 scenes / roadmap（本提交） |
| 工程 Sprint 1 | M1 Core export + 切页事务 |
| Sprint 2 | M2 Store API + 单测 / 手动 demo |
| Sprint 3 | M3 `<Pages />` 接入 `apps/demo` |

---

## 8. 相关代码锚点

- `packages/core/src/handlers/SceneHandler.ts` — 现有 `importFromJSON`
- `packages/react-editor/src/pages/pages.tsx` — UI 占位
- `packages/editor-store` / `react-editor` store — 挂载 `scenes` 状态
- `apps/docs/docs/store-api/scenes.md` — 对外说明
