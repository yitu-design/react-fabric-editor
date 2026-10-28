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

React 工具栏 / 图层面板用的界面快照（`CanvasView` + `useSyncExternalStore`）在 `@ydesign/react-editor` 的 `src/canvas-view`。那是 React 订阅，不进这个包。本包继续只保存文档和会话，Vue 编辑器共用同一份 API。实现和事件流见 `packages/react-editor/README.md` 的「CanvasView」一节。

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
| `createStore({ key, token? })` | 创建 store 实例 |
| `Store` / `StoreType` | MST 模型类型 |
| `setNotify(fn)` | 注入 toast 实现（默认仅 console.log） |
| `getNotify()` | 读取当前 notify |
| `getToken()` | 读取当前注入的 token |
| `Font` | 字体 MST 模型 |
| `forEveryChild` | 遍历 fabric 对象树工具 |
| `utils/download` | `downloadFile(blob, filename)` |
| `utils/fonts` | `loadFont` / `injectCustomFont` / `injectGoogleFont` 等 |
| `utils` | `getJSONFontFamily` / `getRandomColor` / `convertFillToPickerValue` / `isVectorShape` |

## 字体处理架构

字体相关代码分布在三层，职责分离如下：

```
宿主 App / Project（业务层，react-editor 自带参考实现）
       ↓ 拉取团队字体、填充字体库
globalFonts（模块级 MobX 数组，utils/fonts.ts）
       ↓ loadJSON 时与模板字体求交集
store.fonts（MST 数组，当前设计稿关联的字体）
       ↓ addFont / reaction / UI 懒加载
store.loadFont → injectCustomFont | injectGoogleFont → fonts.loadFont
       ↓
UI 预览 + Fabric canvas 渲染 textbox
```

### 两套字体列表

| 存储 | 位置 | 含义 |
| --- | --- | --- |
| `globalFonts` | `utils/fonts.ts` 中的 MobX 全局数组 | **字体库**：团队/公共字体目录，供下拉选择 |
| `store.fonts` | `Store` 上的 MST `fonts[]` | **项目字体**：当前设计稿在用的字体（模板带入 + 用户上传/选择） |

两者结构均为 `FONT`：

```ts
type FONT = {
  fontFamily: string;  // 字体族名（Fabric textbox 使用）
  url?: string;        // 单文件地址，或 base64 data URL
  img?: string;        // 预览图（字体下拉列表展示）
  name?: string;       // 显示名称
  styles?: Array<{     // 多字重/斜体变体
    src: string;
    fontStyle?: string;
    fontWeight?: string;
  }>;
};
```

### 阶段 1：填充字体库（业务层）

`editor-store` **不包含**远程接口；由宿主通过 `replaceGlobalFonts()` 写入 `globalFonts`。

`react-editor` 的参考实现是 `Project.getGlobalFont()`：

1. 无 `store.token` → 跳过，不拉远程字体
2. 调用方传入 `fonts[]` → 直接 `replaceGlobalFonts(fonts)`
3. 否则 → 请求团队字体 API，格式化后 `replaceGlobalFonts(fonts)`

典型接入（demo）：

```ts
project.getGlobalFont(); // 应用初始化时调用
```

此阶段只更新**字体目录**，不注入 CSS，也不修改画布文字。

### 阶段 2：加载模板时绑定项目字体（`loadJSON`）

打开设计稿时，`store.loadJSON` 会：

1. `getJSONFontFamily(data.objects)` — 递归遍历 `textbox`，收集用到的 `fontFamily`
2. 与 `globalFonts` **求交集** — 匹配到团队字体配置（含 `url` / `img`）
3. 写入 `store.fonts`：
   - 有交集 → `store.fonts = intersection`（保留完整 FONT 配置）
   - 无交集 → 退化为模板中的裸 `fontFamily` 列表（可能只有名字、没有 `url`）

```ts
// store.ts loadJSON 核心逻辑（简化）
const fontFamilies = getJSONFontFamily(data.objects);
const intersection = globalFonts.filter(b =>
  fontFamilies.some(a => a.fontFamily === b.fontFamily)
);
self.fonts = cast(intersection.length ? intersection : fontFamilies);
```

> **注意**：若 `loadJSON` 早于 `getGlobalFont` 完成，交集可能为空，自定义字体的 `url` 会丢失。宿主应保证字体库先就绪，或加载完成后再 `loadJSON`。

### 阶段 3：注入 CSS 并等待字体可用（`loadFont`）

`store.loadFont(fontFamily)` 是统一的加载入口：

```
store.loadFont(fontFamily)
    │
    ├─ 查配置：store.fonts → globalFonts
    │
    ├─ 有 url / styles（自定义 / 团队字体）
    │     └─ injectCustomFont → 动态插入 @font-face 到 <style id="custom-font-style">
    │
    └─ 无配置（假定 Google Font）
          └─ injectGoogleFont → 插入 <link href="fonts.googleapis.com/...">
    │
    └─ Promise.all → fonts.loadFont() 等待每个变体可用
          ├─ 优先 document.fonts.load()
          └─ 降级：canvas 测宽轮询（默认最多 ~6s）
```

默认加载 `normal/400` 与 `bold/700` 两个变体；若 `FONT.styles` 有配置则使用自定义变体列表。

相关 API（`utils/fonts.ts`）：

| 函数 | 说明 |
| --- | --- |
| `replaceGlobalFonts(fonts)` | 整体替换字体库 |
| `addGlobalFont` / `removeGlobalFont` | 增删单个库内字体 |
| `injectCustomFont(font)` | 注入 `@font-face`（带去重缓存） |
| `injectGoogleFont(fontFamily)` | 注入 Google Fonts `<link>` |
| `loadFont(family, style?, weight?)` | 等待字体在浏览器中可用 |
| `isFontLoaded(family)` | 查询是否已加载 |
| `setFontLoadTimeoutCallback(fn)` | 自定义加载超时回调 |
| `setGoogleFontsVariants(v)` | 配置 Google Fonts 变体 |

Store 侧 API：

| 方法 | 说明 |
| --- | --- |
| `addFont(font)` | 去重后写入 `store.fonts` 并 `loadFont` |
| `removeFont(fontFamily)` | 从 `store.fonts` 移除 |
| `loadFont(fontFamily)` | 查配置 → 注入 → 等待加载 |

`afterCreate` 中注册了 MobX `reaction`：`store.fonts` 新增条目时自动调用 `loadFont`。

### 阶段 4：UI 层消费（react-editor 参考实现）

`react-editor` 在工具栏和侧边栏中消费上述能力，逻辑不在 `editor-store` 内：

**工具栏字体下拉**（`toolbar/text-toolbar.tsx`）

- 列表来源：`getJSONFontFamily(store.objects)`（画布已用字体，置顶） + 分隔线 + `store.fonts.concat(globalFonts)`，按 `fontFamily` 去重
- 虚拟列表懒加载：每个 `FontItem` 进入视口时 `store.loadFont(fontFamily)`
- 选中字体：`store.addFont(item)` + `objectsHandler.setTextStyle({ fontFamily })`

**侧边栏文字面板**（`side-panel/text-panel.tsx`）

- 挂载时预加载 `Roboto`
- `store.fonts` 变化时重新 `loadFont` 全部项目字体
- 上传字体：读文件 → base64 → `store.addFont({ fontFamily, name, url: base64 })`

### 画布 vs UI

- `objectsHandler.setTextStyle({ fontFamily })` 只修改 Fabric 对象属性
- UI 下拉预览和 canvas 正确渲染都依赖先执行 `loadFont`，将字体注入页面

### 扩展与自定义

```ts
import { createStore, replaceGlobalFonts, setNotify } from '@ydesign/editor-store';

// 1. 注入自己的字体库（无需走 Project API）
replaceGlobalFonts([
  { fontFamily: 'MyFont', url: 'https://cdn.example.com/my.woff2', name: '我的字体' },
]);

// 2. 运行时添加并加载
const store = createStore({ key: 'design' });
store.addFont({ fontFamily: 'MyFont', url: '...', name: '我的字体' });
await store.loadFont('MyFont');

// 3. 加载超时提示
import { setFontLoadTimeoutCallback } from '@ydesign/editor-store/utils/fonts';
setFontLoadTimeoutCallback(msg => toast.warn(msg));
```

业务层（自动保存、团队字体 API、URL 路由）见 `@ydesign/react-editor` 的 `project.ts` 与 [react-editor README](../react-editor/README.md#字体)。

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
