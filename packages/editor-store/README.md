# @ydesign/editor-store

设计编辑器的**框架无关通用 store 层**。

底层基于 [MobX-State-Tree](https://mobx-state-tree.js.org/)，被 `@ydesign/react-editor` 和 `@ydesign/vue-editor` 共享消费。

- React 侧通过 `mobx-react-lite` 接入响应式
- Vue 侧通过 `mobx-vue-lite` 接入响应式
- 两边消费**同一份 store API**，写一次跨两个框架

## 设计边界

只包含和"画布编辑器"自身相关的**通用能力**：

- 应用状态（width / height / scale / unit / selectedElementsIds / openedSidePanel / fonts / backgroundColor …）
- 画布操作代理（`set` / `addElement` / `deleteElements` / `setSize` / 图层 / 撤销重做接入）
- 引擎能力（`toDataURL` / `toBlob` / `saveAsImage` / `loadJSON` / `toJSON`）
- 字体加载（`loadFont` / `addFont` / `removeFont`）

**不包含**任何业务相关逻辑，例如：

- ❌ 远程接口调用（模板/作图记录/团队字体接口等）
- ❌ 自动保存策略 + 5s 防抖
- ❌ URL 路由约定（`/design?id=xx&type=record`）
- ❌ 对象存储上传（COS / OSS）
- ❌ axios / fetch 实例和拦截器

这些**业务逻辑**由使用方实现：`react-editor` / `vue-editor` 各自带一份"参考实现"（`project.ts` 等），业务方可直接使用、fork 改造、或完全自己重写。

## 核心导出

| 导出 | 说明 |
|---|---|
| `createStore({ key, token?, workspaceId? })` | 创建 store 实例 |
| `Store` / `StoreType` | MST 模型类型 |
| `setNotify(fn)` | 注入 toast 实现（默认仅 console.log） |
| `getNotify()` | 读取当前 notify |
| `getToken()` | 读取当前注入的 token |
| `Font` | 字体 MST 模型 |
| `forEveryChild` | 遍历 fabric 对象树工具 |
| `utils/download` | `downloadFile(blob, filename)` |
| `utils/fonts` | `loadFont` / `injectCustomFont` / `injectGoogleFont` 等 |
| `utils` | `getJSONFontFamily` / `getRandomColor` / `convertFillToPickerValue` / `isVectorShape` |

## 安装

```bash
pnpm add @ydesign/editor-store mobx mobx-state-tree
```

`mobx` 和 `mobx-state-tree` 是 peer dep，必须在使用方安装。

## React 侧使用

```ts
import { createStore, setNotify } from '@ydesign/editor-store';
import { observer } from 'mobx-react-lite';
import { message } from 'antd';

setNotify((level, msg) => {
  const fn = level === 'warn' ? message.warning : message[level];
  fn?.(msg);
});

const store = createStore({ key: 'my-design' });

export const ZoomDisplay = observer(() => <div>{store.scale}</div>);
```

## Vue 侧使用

```ts
import { createStore } from '@ydesign/editor-store';
import { useObserver } from 'mobx-vue-lite';

const store = createStore({ key: 'my-design' });

const ZoomDisplay = defineComponent({
  setup() {
    return useObserver(() => h('div', store.scale));
  },
});
```

## Notify 抽象

editor-store 内部某些场景需要给用户提示（如"超出最大画布尺寸"）。
为了保持框架无关，editor-store **不依赖任何 UI 组件库**，而是暴露一个回调注入点：

```ts
import { setNotify } from '@ydesign/editor-store';

// React + antd
setNotify((level, msg) => antdMessage[level === 'warn' ? 'warning' : level](msg));

// Vue + element-plus
setNotify((level, msg) => ElMessage({ type: level, message: msg }));

// 不注入：默认 console.log
```

## 与其他包的关系

```
@ydesign/core              ← 画布 / Fabric.js / handlers（无状态）
       ↓
@ydesign/editor-store      ← 通用 store（依赖 core）
       ↓
@ydesign/react-editor      ← React UI 组装层 + 自带的参考 project.ts
@ydesign/vue-editor        ← Vue UI 组装层 + 自带的参考 project.ts
```
