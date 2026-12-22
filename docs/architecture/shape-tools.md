# 图形工具规划（方案，待确认）

现状：v2 已有矩形及填充、描边（含虚线）、圆角、投影、翻转。旧版的圆、椭圆、三角形和 path 形状尚未进入 v2 文档模型。

## 1. Fabric 7.4 能提供什么

| 能力 | Fabric 7.4 | 结论 |
| --- | --- | --- |
| 填充、描边、虚线、端点/拐角、投影 | 内置 | 直接使用 |
| 矩形圆角 | 内置 `rx/ry`，四角相同 | 四角独立圆角需自行生成路径 |
| 多边形、路径 | `Polygon` / `Path` | 尺寸由点反算，修改 `width/height` 不会改变形状，与“宽高由文档决定”冲突 |
| 节点编辑 | `createPolyControls` / `createPathControls` | 可用；它直接修改 Fabric 对象，需另写回文档，且要处理翻转、缩放后的坐标 |
| 路径解析与化简 | `util.parsePath` / `makePathSimpler` | 用于统一渲染，圆弧会转成贝塞尔 |
| 描边居内/居外 | 无，只有居中 | 需裁剪实现 |
| 多重填充/描边、布尔运算 | 无 | 需自行实现或引入第三方库 |

## 2. 数据模型

保留 `rect`，其余封闭图形共用一个 `shape` 类型，差异只在 `geometry`：

```ts
interface ShapeElement extends BaseElement, ShapeStyle {
  type: 'shape';
  geometry:
    | { kind: 'ellipse' }
    | { kind: 'polygon'; sides: number; cornerRadius?: number }   // 三角形即 sides: 3
    | { kind: 'star'; points: number; innerRatio: number; cornerRadius?: number }
    | { kind: 'path'; d: string; viewBox: [number, number] };     // 旧版形状库、SVG 导入
}
```

- 不为每种图形各建一个类型：否则渲染、样式、导入导出、UI 都要逐个加分支。
- 保存参数（边数、内径比）而不是点坐标，图形才能随时再调整。
- 直线/箭头没有填充，且靠两个端点编辑，单独使用 `line` 类型。

## 3. 分层

| 层 | 职责 | 依赖 Fabric |
| --- | --- | --- |
| `models/shapes.ts` | 几何参数 → 路径（纯函数） | 否 |
| `models/style.ts`（已有） | 每类元素支持哪些样式 | 否 |
| `plugins/shapes.ts` | `addShape` / `updateShapeGeometry` / `replaceShape` 命令，形状注册表 | 否 |
| `renderer/fabric` | 按 `geometry.kind` 映射到 Fabric 原生类（`Ellipse` / `Polygon` / `Path`），同步尺寸到文档宽高 | 是 |
| `plugins/fabric/shape-controls` | 画布上的参数控制点、节点编辑 | 是 |

形状库是数据：业务通过注册表追加自己的形状，不改内核。

## 4. UI

- **左侧形状面板**：点击插入到页面中央；选工具后在画布上拖拽绘制（Shift 等比，Alt 从中心）。
- **顶部工具栏**：填充、描边、圆角、投影、替换形状，按 `getSupportedStyles` 自动显示。只放高频项。
- **画布控制点**：拖动调圆角、星形内径。
- **双击**：进入节点编辑，Esc 退出（与图片裁剪一致）。

## 5. 分期

1. **补齐旧版能力**：`shape` 类型、统一渲染、旧格式导入、形状面板、替换形状。
2. **图形专属编辑**：边数/角数/内径、画布控制点、拖拽绘制、直线与箭头、描边端点与拐角。
3. **复用几何**：图片蒙版（应用蒙版）使用同一份 `geometry`；图形内文字（依赖 `text` 渲染先补齐）。
4. **矢量编辑**：节点编辑、钢笔、描边居内/居外、布尔运算。

建议 v1.0.0 包含第 1、2 期。`geometry` 会写进用户保存的文件，须在发布前定稿；第 3、4 期可在之后以新增方式加入。
