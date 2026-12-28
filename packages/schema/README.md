# @ydesign/schema

YDesign 设计稿 `schemaVersion` 2 的唯一结构定义。无 DOM、无 Fabric、无编辑器。

- 用 Zod 描述文档、页面和元素
- 导出 TypeScript 类型
- 提供编辑器加载用的宽松校验，以及 AI / 转换器输出用的完整校验
- 构建时生成 `design.schema.json`，给 AI 和外部工具使用

字段清单见 [document-schema.md](../../docs/architecture/document-schema.md)。

## 安装

```bash
pnpm add @ydesign/schema
```

需要 Node.js ≥ 20。

## 用法

```ts
import {
  SCHEMA_VERSION,
  parseDesign,
  validateDesign,
  normalizeDesign,
  designJsonSchema,
} from '@ydesign/schema';
import schema from '@ydesign/schema/design.schema.json' with { type: 'json' };

const result = validateDesign(input, { mode: 'canonical' });
if (!result.success) {
  console.error(result.issues);
}

const document = parseDesign(input, { mode: 'canonical' });
const loaded = parseDesign(file, { mode: 'lenient' });
const normalized = normalizeDesign(loaded);
```

`SCHEMA_VERSION` 当前为 `"2.1.0"`。宽松模式接受 `2.0.0` 与 `2.1.0`，允许省略缺省字段，并保留未知字段。完整模式要求写出文档规定的必填字段，缺字段时会报出路径。

`normalizeDesign` 只补文档已规定的缺省值，不改字段含义，也不把旧 Fabric JSON 转成 v2。

## 几何约定

- 坐标原点在页面左上角，`x` 向右，`y` 向下
- 旋转绕元素中心顺时针，角度在 `[0, 360)`
- 组内坐标相对组左上角
- 图片不提供圆角。无蒙版图片用原生矩形描边；有蒙版时沿轮廓描边
