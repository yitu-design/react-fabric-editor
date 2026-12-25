# 图形工具规划

进度：第 1、2 期已完成；第 3 期图片蒙版已完成，图形内文字待做；第 4 期待做。

## 1. Fabric 7.4 能提供什么

| 能力 | Fabric 7.4 | 做法 |
| --- | --- | --- |
| 填充、描边、虚线、线头/拐角、投影 | 内置 | 直接使用 |
| 矩形圆角 | 内置 `rx/ry`，四角相同 | 直接使用；四角独立圆角需自行生成路径 |
| 椭圆、多边形、路径 | `Ellipse` / `Polygon` / `Path` | 映射到原生类；多边形按文档宽高重算顶点，路径用 scale 拉伸 |
| 直线 | `Line` 已弃用，且没有端点样式 | 扩展 `FabricObject` 实现 `LineObject`（官方推荐的扩展方式） |
| 节点编辑 | `createPolyControls` / `createPathControls` | 可用；它直接修改 Fabric 对象，需另写回文档 |
| 描边居内/居外 | 无，只有居中 | 需裁剪实现 |
| 多重填充/描边、布尔运算 | 无 | 需自行实现或引入第三方库 |

## 2. 数据模型

保留 `rect`，其余封闭图形共用一个 `shape` 类型，差异只在 `geometry`；直线与箭头使用 `line`：

```ts
interface ShapeElement extends BaseElement {
  type: 'shape';
  geometry:
    | { kind: 'ellipse' }
    | { kind: 'polygon'; sides: number }                        // 三角形即 sides: 3
    | { kind: 'star'; points: number; innerRatio: number }
    | { kind: 'path'; d: string; viewBox: [number, number] };   // 路径左上角为 (0, 0)
}

interface LineElement extends BaseElement {
  type: 'line';        // width = 长度，height 恒为 0，方向由 rotation 表示
  stroke: string;      // 仅纯色
  strokeWidth: number;
  startMarker?: 'none' | 'arrow' | 'triangle' | 'circle';
  endMarker?: 'none' | 'arrow' | 'triangle' | 'circle';
}
```

- 不为每种图形各建一个类型：否则渲染、样式、导入导出、UI 都要逐个加分支。
- 保存参数（边数、内径比）而不是点坐标，图形才能随时再调整。
- 直线沿用“中心 + 旋转”的通用约定，对齐、分布、组合、翻转不需要特殊处理；端点坐标用 `getLineEndpoints` / `getLineGeometry` 换算。
- 多边形、星形的圆角（`cornerRadius`）尚未实现，之后可作为可选字段加入，不影响已保存的文件。

## 3. 分层

| 层 | 职责 | 依赖 Fabric |
| --- | --- | --- |
| `models/shapes.ts` | 几何参数 → 路径（纯函数） | 否 |
| `models/style.ts`（已有） | 每类元素支持哪些样式 | 否 |
| `models/line.ts`、`models/draw.ts` | 直线端点换算与绘制路径、拖拽绘制的外框规则 | 否 |
| `plugins/shapes.ts` | `addShape` / `addLine` / `replaceShape` / `updateShapeGeometry` / `swapLineMarkers` 命令 | 否 |
| `renderer/fabric` | 按 `geometry.kind` 映射到 Fabric 原生类（`Ellipse` / `Polygon` / `Path`）与 `LineObject`，同步尺寸到文档宽高 | 是 |
| `plugins/fabric/shape-controls` | 圆角、星形内径控制点；拖动只改画布，松手后以命令写回 | 是 |
| `plugins/fabric/draw` | 拖拽绘制（`startDrawing` / `cancelDrawing`），状态在 `session.overlay.drawing` | 是 |

形状库是数据（`SHAPE_PRESETS`）：业务按同样结构准备自己的形状，传给 `addShape` 或 `startDrawing` 即可，不改内核。

## 4. UI

以下在 `@ydesign/react-editor` 中已实现，双击节点编辑除外：

- **左侧形状面板**：点击插入到页面中央；打开「在画布上拖拽绘制」后，选图形再到画布上拖动（Shift 等比，Alt 从中心）。
- **顶部工具栏**：填充、描边、圆角、投影、替换形状、图形参数、直线端点，按 `getSupportedStyles` 自动显示。只放高频项。
- **画布控制点**：拖动调圆角、星形内径。
- **双击**：进入节点编辑，Esc 退出（与图片裁剪一致）。

## 5. 分期

1. **补齐旧版能力（已完成）**：`shape` 类型、统一渲染、旧格式导入、形状面板、替换形状。
2. **图形专属编辑（已完成）**：边数/角数/内径、画布控制点、拖拽绘制、直线与箭头、描边端点与拐角。
3. **复用几何**：图片蒙版已完成，使用同一份 `geometry`；图形内文字待做。
4. **矢量编辑**：节点编辑、钢笔、描边居内/居外、布尔运算。

`geometry` 与 `line` 的字段会写进用户保存的文件，须在 v1.0.0 发布前定稿；第 3、4 期可在之后以新增方式加入。
