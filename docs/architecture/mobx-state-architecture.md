# MobX 状态方案架构说明

> 本文梳理 `@ydesign/react-editor` 中 **mobx / mobx-state-tree / mobx-react-lite** 三者的分工与关系，并说明 `vue-editor` 如何复用同一套 store。  
> 关联文档：[v0.2-architecture.md](./v0.2-architecture.md)

---

## 1. 一句话分工

| 包 | 角色 | 类比 |
|---|---|---|
| **`mobx`** | 响应式内核 | 发动机 |
| **`mobx-state-tree` (MST)** | 结构化 Store 模型 | 整车底盘 + 规范 |
| **`mobx-react-lite`** | React 与 MobX 的胶水层 | React 专用方向盘 |

- `mobx-react-lite` **只属于 React 侧**；做 `vue-editor` 时换成 **`mobx-vue-lite`**，Store 本身不用重写。
- 主编辑器状态集中在 **`@ydesign/editor-store`**，与 UI 框架解耦。

---

## 2. 整体分层

```
@ydesign/core                 ← 画布 / Fabric.js / handlers（无 UI 框架、无应用状态）
        ↓
@ydesign/editor-store         ← 通用 Store（MST + 少量裸 mobx，框架无关）⭐
        ↓
@ydesign/react-editor         ← React UI 组装（业务 project 在 apps/demo）
@ydesign/vue-editor（规划）    ← Vue UI 组装 + project 业务参考实现
```

```mermaid
flowchart TB
  subgraph UI["UI 组装层（框架相关）"]
    RE["@ydesign/react-editor"]
    VE["@ydesign/vue-editor（规划）"]
  end

  subgraph Bind["框架绑定层"]
    MRL["mobx-react-lite → observer()"]
    MVL["mobx-vue-lite → useObserver()"]
  end

  subgraph Store["@ydesign/editor-store（框架无关）"]
    MST["mobx-state-tree：Store 模型"]
    MX["mobx：reaction / observable 补丁"]
  end

  subgraph Core["@ydesign/core（无状态）"]
    ED["Editor / Fabric / handlers"]
  end

  RE --> MRL --> Store
  VE --> MVL --> Store
  Store --> Core
  MST --> MX
```

---

## 3. 三个 MobX 包各自管什么

### 3.1 `mobx-state-tree` — 主 Store（`@ydesign/editor-store`）

`Store` 用 MST 定义，是编辑器的**应用状态中心**：

- **UI / 会话状态**：`width` / `height` / `scale` / `unit` / `openedSidePanel` / `selectedElementsIds` / `backgroundColor` / `fonts` …
- **高频画布便利封装**（薄代理）：`set()`、`addElement()`、`deleteElements()`、`setSize()`、`setBackgroundColor()` → 转调 `store.editor.*Handler`
- **快照与变更**：`onSnapshot(self.objects)` 驱动 `store.on('change', callback)`（供自动保存等业务层使用）
- **异步流程**：`flow`（如 `loadJSON`）

**不是**「所有画布能力的唯一入口」。历史、真实缩放、裁剪、滤镜、对齐、组合等仍走 `store.editor?.xxxHandler`。设计原则见下方 **§4.1 Store vs Handler**。

关键设计：

```ts
editor: types.frozen<Editor | null>(null)
```

`editor` 是 **frozen**：MST 不深度追踪 Fabric 对象树。画布真实状态在 `@ydesign/core` 的 `Editor` 里；Store 负责桥接 + 同步 UI 需要的那部分（选中 id、背景色、尺寸等）。

**实现位置**：`packages/editor-store/src/store.ts`

### 3.2 `mobx`（裸 MobX）— MST 之外的补充

MST 底层就是 MobX，但项目里还有几处**直接使用 mobx**：

| 位置 | 用法 | 原因 |
|---|---|---|
| `editor-store/store.ts` | `reaction`、`observable(TOKEN)` | 监听 `fonts` 变化自动 `loadFont`；token 容器 |
| `react-editor/project.ts` | `makeAutoObservable(this)` | ~~已迁出~~ → 现为 `apps/demo/src/project.ts`（业务类：自动保存、接口、路由） |
| `react-editor/utils/l10n.ts` | `observable` 翻译表 | 轻量全局 i18n |
| 部分 side-panel | `reaction` | 局部副作用 |

归纳：

- **编辑器主状态** → MST（`editor-store`）
- **业务层 Project、i18n 等** → 普通 MobX class / observable（Project 在业务仓库 / demo）

### 3.3 `mobx-react-lite` — 仅 React UI 绑定

`react-editor` 中几乎所有读 `store` 的组件都包一层 `observer()`：

```ts
import { observer } from 'mobx-react-lite';

export const Toolbar = observer(({ store }) => {
  // 读取 store.scale / store.selectedElements → 自动重渲染
});
```

它**不定义状态**，只负责让 React 组件订阅 MST/MobX 的变化。

**不做 Vue 绑定**；Vue 侧用 `mobx-vue-lite` 的 `useObserver` / `observer`。

---

## 4. Store 内部几个核心概念

`editor-store` 注释里强调的选中关系：

| 名称 | 类型 | 说明 |
|---|---|---|
| `selectedElementsIds` | MST 数组 | 可序列化的选中 id 列表 |
| `selectedElements` | computed view | 根据 id 从 `editor.objectsHandler` 取 Fabric 实例 |
| `selectElements(ids)` | action | 写入 `selectedElementsIds` |
| `selectedShapes` | computed view | 递归展开 group，过滤出非 group 形状 |

**`store.editor`** 在 `Workspace` mount 之前为 `null`；初始化、历史、导出等都要 `store.editor?.xxx` 可选链。

### 4.1 Store vs Handler（设计原则）

底层是 Fabric.js Handler；Store 上部分方法是为 DX 做的薄封装（曾参考 Polotno「一切走 store」）。**不必把所有 Handler 再包一层。**

| 分类 | 用哪里 | 例子 |
| --- | --- | --- |
| **A. Store 自有** | 仅 `store.*` | `setUnit`、`openSidePanel`、`fonts`、`selectElements(ids)`、`setScale`（显示值） |
| **B. Store 便利** | 优先 `store.*` → 转发 Handler | `set` / `addElement` / `setSize` / `loadJSON` / `toBlob` / `moveElements*` |
| **C. Handler 专用** | `store.editor?.xxxHandler` | `historyHandler`、`zoomHandler`（真实缩放）、裁剪/滤镜/对齐/组合/消除笔… |

**易混双通道：**

| 主题 | Store | Handler |
| --- | --- | --- |
| 选中 | `selectElements(string[])` 写 MST ids | `objectsHandler.select(FabricObject[])` 改画布选区 |
| 缩放 | `setScale` / `scale` UI 数字 | `zoomHandler.zoomToFit` 等真实视口 |

**空 stub（勿用）：** `store.clear()`、`store.setElementZIndex` → 用对应 Handler。

**新增 API 规则：**

1. 需要可观察 UI 镜像或跨面板高频复用 → 可留在 Store（B）
2. 模式化引擎能力（历史、工具模式）→ 只暴露 Handler（C）
3. 已有 Handler 就不要为「像 Polotno」再空包一层

对外集成文档的完整决策表见：

- [`packages/react-editor/README.md` · Store vs Handler](../../packages/react-editor/README.md#store-vs-handler)
- [`.agents/skills/react-editor/api-reference.md`](../../.agents/skills/react-editor/api-reference.md)

---

## 5. 典型数据流

```
用户操作工具栏
  → store.set({ fill: '#f00' })           // MST action（editor-store）
  → editor.objectsHandler.update()        // @ydesign/core 改画布
  → editor 触发 object:modified 等事件
  → store._triggerUpdate()                // 刷新 computed view
  → observer 包裹的 React 组件重渲染      // mobx-react-lite
```

业务保存（`project.ts`）另一条线：

```
画布 objects 变化 → store.objects 快照变化
  → store.on('change') 回调
  → Project.requestSave()（makeAutoObservable 的 Project 实例）
  → 5s 防抖后调远端接口
```

---

## 6. peerDependencies 为什么这样拆

### `@ydesign/editor-store`

```json
"peerDependencies": {
  "mobx": "^6.x",
  "mobx-state-tree": "^6.x"
}
```

Store 模型本身只需要 **mobx + MST**。

### `@ydesign/react-editor`

```json
"peerDependencies": {
  "mobx": "^6.x",
  "mobx-react-lite": "^4.x",
  "mobx-state-tree": "^6.x"
}
```

应用安装 `react-editor` 时需要三者：

1. **mobx-state-tree** — 跑 `editor-store` 的 `Store.create()`
2. **mobx** — MST 底层 + `Project` / `l10n` 等裸 observable
3. **mobx-react-lite** — 所有 `observer` 组件

`react-editor/src/model/store.ts` 仅是 re-export shim，真实实现已迁至 `@ydesign/editor-store`。

---

## 7. 与内置 shadcn 组件状态的关系（不要混淆）

| 层级 | 管什么 | 例子 |
|---|---|---|
| 内置 shadcn 组件状态 | **单个 UI 组件内部**交互 | Popover open/close、ColorPicker 面板拖拽 |
| MST Store | **整个编辑器应用**业务状态 | 选中元素、缩放、侧栏、背景色 |

两者正交：调整 `react-editor` 内置 shadcn 组件不影响 `editor-store`；做 `vue-editor` 时同样只换 UI 绑定层。

---

## 8. vue-editor：MST 是否可以沿用？

**可以，且应该沿用。**

| 包 | react-editor | vue-editor（规划） |
|---|---|---|
| `@ydesign/editor-store` | ✅ 共用 | ✅ 共用 |
| `mobx` | ✅ peer | ✅ peer |
| `mobx-state-tree` | ✅ peer | ✅ peer |
| `mobx-react-lite` | ✅ peer | ❌ 不需要 |
| `mobx-vue-lite` | ❌ | ✅ peer |

```ts
// 同一份 store
import { createStore } from '@ydesign/editor-store';
const store = createStore({ key: 'my-design' });

// React
import { observer } from 'mobx-react-lite';
const Toolbar = observer(({ store }) => <div>{store.scale}</div>);

// Vue
import { useObserver } from 'mobx-vue-lite';
// defineComponent + useObserver(() => h('div', store.scale))
```

对外 API 保持一致：

```ts
store.set({ fill: '#f00' }, element);
store.openSidePanel('templates');
store.editor?.historyHandler.undo();
```

这与 Polotno 等「单 store + 多 UI 框架」的路线一致。

---

## 9. 设计边界（editor-store vs project）

### `@ydesign/editor-store` 包含

- 应用状态与画布操作代理
- `loadJSON` / `toJSON` / `saveAsImage` 等引擎能力封装
- `setNotify` 注入 toast（框架无关）
- 字体加载工具

### `@ydesign/editor-store` 不包含

- 远端接口（模板、作图记录、团队字体 API）
- 自动保存策略 + 防抖
- URL 路由约定
- 对象存储上传（COS / OSS）

以上属于 **`apps/demo/src/project.ts`**（或未来 **`vue-editor` 侧业务 project**）的**业务参考实现**，业务方可 fork 或完全自写。

`Project` 类用 **`mobx.makeAutoObservable`**，不塞进 MST——业务状态与编辑器 store 刻意分离。

---

## 10. vue-editor 落地建议

1. **沿用** `@ydesign/editor-store` + `mobx` + `mobx-state-tree`，不要为 Vue 另写 Pinia/Vuex Store。
2. **新建** `packages/vue-editor`，peer 依赖 `mobx-vue-lite`，组件用 `useObserver` 订阅 store。
3. **复制模式** `apps/demo/src/project.ts` → 业务方或 `vue-editor` 示例 project（仍可用 `makeAutoObservable`）。
4. **严守边界**：`editor-store` 禁止 import React/Vue；UI 组件只通过 `store` prop 读写状态；**Store vs Handler 分工与 React 版相同**。
5. **Workspace 生命周期**：与 React 版相同，`store.editor` 在画布 mount 后才可用。

---

## 11. 相关源码索引

| 路径 | 说明 |
|---|---|
| `packages/editor-store/src/store.ts` | MST `Store` 模型与 `createStore` |
| `packages/editor-store/src/index.ts` | 包说明与 Vue/React 绑定提示 |
| `packages/editor-store/README.md` | 安装、API、跨框架示例 |
| `packages/react-editor/src/model/store.ts` | 指向 editor-store 的 re-export |
| `packages/core/src/editor.ts` | Handler 挂载入口 |
| `apps/demo/src/project.ts` | 业务 Project（`makeAutoObservable`） |
| `packages/react-editor/src/utils/l10n.ts` | 独立 observable 翻译表 |
| `packages/react-editor/README.md` | 集成指南含 Store vs Handler |
| `.agents/skills/react-editor/api-reference.md` | AI / 集成方 API 决策表 |
| `docs/architecture/v0.2-architecture.md` | 全站 v0.2 架构与 Phase 规划 |

---

## 12. 维护说明

- 新增**编辑器级**状态字段 → 优先加在 `editor-store` 的 MST 模型上，保证 React/Vue 同步。
- 新增**纯业务**状态（账号、计费、工作空间列表）→ 放在 `Project` 或业务方自己的 store，不要污染 `editor-store`。
- 新增**画布引擎能力** → 优先 `@ydesign/core` Handler；仅当需要可观察镜像或跨 UI 高频便利时，再在 Store 加薄封装。
- 新增 **React 组件**读 store → 必须用 `observer()` 包裹。
- 未来 **Vue 组件** → 用 `mobx-vue-lite`，Store API 不变。
- 不要调用 / 依赖空 stub：`store.clear`、`store.setElementZIndex`。