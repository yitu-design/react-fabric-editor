import { z } from 'zod';

export const SCHEMA_VERSION = '2.1.0' as const;

const schemaVersionLenient = z
  .string()
  .regex(/^2\.\d+\.\d+$/, 'schemaVersion 主版本必须为 2，例如 2.0.0 或 2.1.0')
  .describe('文档格式版本。主版本必须为 2。当前写出 2.1.0，2.0.0 仍可读。');

const schemaVersionCanonical = z
  .enum(['2.0.0', '2.1.0'])
  .describe('文档格式版本。AI 与转换器应写出 2.1.0。2.0.0 仍可被完整校验接受。');

const jsonValue: z.ZodType<unknown> = z.lazy(() =>
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(jsonValue), z.record(z.string(), jsonValue)])
);

export const gradientStopSchema = z
  .looseObject({
    offset: z.number().describe('渐变停靠点位置，0 到 1'),
    color: z.string().describe('该停靠点的 CSS 颜色'),
  })
  .describe('渐变停靠点');

export const gradientPaintSchema = z
  .looseObject({
    type: z.enum(['linear', 'radial']).describe('线性或径向渐变'),
    angle: z.number().optional().describe('线性渐变方向角（度）。0 为左到右，90 为上到下，顺时针。径向渐变忽略此字段'),
    stops: z.array(gradientStopSchema).min(1).describe('渐变停靠点，至少一项'),
  })
  .describe('渐变填充');

export const paintSchema = z.union([z.string(), gradientPaintSchema]).describe(
  '纯色 CSS 字符串（含 rgba / transparent），或线性/径向渐变'
);

export const shadowStyleSchema = z
  .looseObject({
    color: z.string().describe('投影颜色'),
    blur: z.number().describe('模糊半径，单位为页面像素，不随元素缩放旋转翻转变化'),
    offsetX: z.number().describe('水平偏移，单位为页面像素'),
    offsetY: z.number().describe('垂直偏移，单位为页面像素'),
  })
  .describe('投影');

export const strokeCapSchema = z.enum(['butt', 'round', 'square']).describe('虚线段端点形状，缺省 butt');
export const strokeJoinSchema = z.enum(['miter', 'round', 'bevel']).describe('拐角形状，缺省 miter');
export const strokeAlignSchema = z
  .enum(['inside', 'center', 'outside'])
  .describe('封闭轮廓描边位置，相对元素几何框。矩形和图形缺省 center。图片、直线和文字不使用');

export const shapeGeometrySchema = z
  .discriminatedUnion('kind', [
    z.looseObject({ kind: z.literal('ellipse') }).describe('椭圆，贴合元素包围盒'),
    z
      .looseObject({
        kind: z.literal('polygon'),
        sides: z.number().describe('边数。三角形为 3，范围 3 到 20'),
      })
      .describe('正多边形'),
    z
      .looseObject({
        kind: z.literal('star'),
        points: z.number().describe('角数，范围 3 到 20'),
        innerRatio: z.number().describe('内径比例，范围 0.1 到 0.95'),
      })
      .describe('星形'),
    z
      .looseObject({
        kind: z.literal('path'),
        d: z.string().describe('SVG path 的 d 属性'),
        viewBox: z.tuple([z.number(), z.number()]).describe('路径自身尺寸。元素 width / height 负责拉伸'),
      })
      .describe('自由路径'),
  ])
  .describe('参数化或自由路径封闭图形');

export const lineMarkerSchema = z.enum(['none', 'arrow', 'triangle', 'circle']).describe('直线端点样式');

export const textCharStyleSchema = z
  .looseObject({
    fill: paintSchema.optional(),
    stroke: paintSchema.optional(),
    strokeWidth: z.number().optional(),
    fontFamily: z.string().optional(),
    fontSize: z.number().optional(),
    fontWeight: z.union([z.literal('normal'), z.literal('bold'), z.number()]).optional(),
    fontStyle: z.enum(['normal', 'italic']).optional(),
    underline: z.boolean().optional(),
    linethrough: z.boolean().optional(),
  })
  .describe('部分文字样式，只记录与整体不同的属性');

export const textStyleRangeSchema = z
  .looseObject({
    start: z.number().describe('起始字下标，含'),
    end: z.number().describe('结束字下标，不含。换行符算一个字'),
    style: textCharStyleSchema,
  })
  .describe('局部文字样式区间');

export const imageCropSchema = z
  .looseObject({
    x: z.number().describe('裁剪框左上角，源图像素坐标'),
    y: z.number().describe('裁剪框左上角，源图像素坐标'),
    width: z.number().describe('裁剪宽度，源图像素'),
    height: z.number().describe('裁剪高度，源图像素'),
  })
  .describe('图片裁剪');

export const imageFilterSchema = z
  .looseObject({
    type: z.string().describe('滤镜类型。未知 type 原样保存，渲染时跳过'),
    blur: z.number().optional().describe('Blur 强度，缺省 0.3'),
    brightness: z.number().optional(),
    contrast: z.number().optional(),
    saturation: z.number().optional(),
    vibrance: z.number().optional(),
    rotation: z.number().optional(),
    noise: z.number().optional(),
    blocksize: z.number().optional(),
    color: z.string().optional(),
    distance: z.number().optional(),
    mode: z.string().optional(),
  })
  .describe('图片滤镜。参数名与 Fabric 滤镜构造参数一致');

export const fontResourceSchema = z
  .looseObject({
    fontFamily: z.string().describe('字体家族名，必填'),
    name: z.string().optional().describe('显示名称，缺省为 fontFamily'),
    url: z.string().optional().describe('单个字体文件地址。有多个字重或斜体时改用 styles'),
    styles: z
      .array(
        z.looseObject({
          src: z.string().describe('CSS 写法，如 url("https://…/a.woff2")'),
          fontStyle: z.string().optional(),
          fontWeight: z.union([z.string(), z.number()]).optional(),
        })
      )
      .optional(),
    img: z.string().optional().describe('字体列表中的预览图'),
  })
  .describe('文档字体资源。旧文件多出来的字段会原样保留');

const customSchema = z.record(z.string(), z.unknown()).describe('业务自定义数据，内核不解释');

type Mode = 'lenient' | 'canonical';

function baseFields(mode: Mode) {
  const optionalNumber = mode === 'lenient' ? z.number().optional() : z.number();
  const optionalBoolean = mode === 'lenient' ? z.boolean().optional() : z.boolean();
  return {
    id: z.string().describe('元素 ID，必填'),
    name: z.string().optional().describe('图层名'),
    x: z.number().describe('未旋转包围盒左上角 x。原点在页面左上角，组内相对组左上角'),
    y: z.number().describe('未旋转包围盒左上角 y。原点在页面左上角，组内相对组左上角'),
    width: z.number().describe('未缩放宽度。直线的 width 为长度'),
    height: z.number().describe('未缩放高度。直线的 height 恒为 0'),
    rotation: optionalNumber.describe('绕元素中心顺时针旋转角度，规范化到 [0, 360)。缺省 0'),
    scaleX: optionalNumber.describe('绕中心水平缩放。缺省 1'),
    scaleY: optionalNumber.describe('绕中心垂直缩放。缺省 1'),
    opacity: optionalNumber.describe('不透明度，0 到 1。缺省 1'),
    visible: optionalBoolean.describe('是否可见。缺省 true'),
    locked: optionalBoolean.describe('是否锁定。缺省 false'),
    flipX: z.boolean().optional().describe('水平翻转。为 false 时可省略'),
    flipY: z.boolean().optional().describe('垂直翻转。为 false 时可省略'),
    skewX: z.number().optional().describe('水平斜切角度（度），缺省 0。变换顺序：先 skewY，再 skewX，再缩放与翻转'),
    skewY: z.number().optional().describe('垂直斜切角度（度），缺省 0。为 0 时可省略'),
    shadow: shadowStyleSchema.optional(),
    custom: customSchema.optional(),
  };
}

function strokeFields() {
  return {
    stroke: paintSchema.optional().describe('描边颜色或渐变'),
    strokeWidth: z.number().optional().describe('描边宽度，文档像素，不随元素缩放'),
    strokeDash: z.array(z.number()).optional().describe('虚线实线段与间隔，单位为描边宽度的倍数。缺省为实线'),
    strokeCap: strokeCapSchema.optional(),
    strokeJoin: strokeJoinSchema.optional(),
    strokeAlign: strokeAlignSchema.optional(),
  };
}

function createElementSchemas(mode: Mode) {
  const base = baseFields(mode);
  const stroke = strokeFields();

  const rect = z
    .looseObject({
      ...base,
      type: z.literal('rect'),
      fill: paintSchema.describe('填充，必填'),
      ...stroke,
      rx: z.number().optional().describe('水平圆角，文档像素'),
      ry: z.number().optional().describe('垂直圆角，文档像素'),
    })
    .describe('矩形。可设置圆角和描边位置');

  const shape = z
    .looseObject({
      ...base,
      type: z.literal('shape'),
      geometry: shapeGeometrySchema.describe('图形几何，必填'),
      fill: paintSchema.describe('填充，必填'),
      ...stroke,
    })
    .describe('参数化或自由路径封闭图形。没有圆角字段');

  const line = z
    .looseObject({
      ...base,
      type: z.literal('line'),
      stroke: z.string().describe('直线描边，仅支持纯色，必填'),
      strokeWidth: z.number().describe('描边宽度，必填'),
      strokeDash: z.array(z.number()).optional().describe('虚线，单位为描边宽度的倍数'),
      strokeCap: strokeCapSchema.optional(),
      startMarker: lineMarkerSchema.optional(),
      endMarker: lineMarkerSchema.optional(),
    })
    .describe('直线与箭头。width 为长度，height 恒为 0，方向由 rotation 表示');

  const text = z
    .looseObject({
      ...base,
      type: z.literal('text'),
      text: z.string().describe('文字内容，必填'),
      fontFamily: z.string().describe('字体家族，必填'),
      fontSize: z.number().describe('字号，必填'),
      fill: paintSchema.describe('文字填充，必填'),
      fontWeight: z.union([z.literal('normal'), z.literal('bold'), z.number()]).optional().describe("缺省 'normal'"),
      fontStyle: z.enum(['normal', 'italic']).optional().describe("缺省 'normal'"),
      underline: z.boolean().optional().describe('缺省 false'),
      linethrough: z.boolean().optional().describe('缺省 false'),
      charSpacing: z.number().optional().describe('字间距，单位为字号的千分之一。缺省 0'),
      textAlign: z.enum(['left', 'center', 'right', 'justify']).optional().describe("缺省 'left'"),
      lineHeight: z.number().optional().describe('行高倍数，缺省 1.2'),
      splitByGrapheme: z.boolean().optional().describe('是否可在任意字符处断行。新建缺省 true'),
      stroke: paintSchema.optional().describe('文字描边。先画描边再画填充'),
      strokeWidth: z.number().optional(),
      styles: z.array(textStyleRangeSchema).optional().describe('局部样式，按位置升序且互不重叠'),
    })
    .describe('文字框。width 决定自动换行；height 由排版结果决定');

  const image = z
    .looseObject({
      ...base,
      type: z.literal('image'),
      src: z.string().describe('图片地址，必填。可为 URL 或 data URL'),
      originalSrc: z.string().optional().describe('高清原图地址。画布用 src 预览，导出时替换'),
      crop: imageCropSchema.optional(),
      mask: shapeGeometrySchema.optional().describe('蒙版形状，贴合图片包围盒。有蒙版时描边沿轮廓绘制'),
      filters: z.array(imageFilterSchema).optional(),
      stroke: paintSchema.optional().describe('图片描边只接受纯色。无蒙版为原生矩形描边，有蒙版沿轮廓居中描边'),
      strokeWidth: z.number().optional(),
      strokeDash: z.array(z.number()).optional(),
      strokeAlign: strokeAlignSchema.optional().describe('已写出的文件可能带此字段。图片渲染忽略它'),
    })
    .describe('图片。不提供圆角。无蒙版用原生矩形描边，有蒙版沿轮廓描边');

  const unknown = z
    .looseObject({
      ...base,
      type: z.literal('unknown'),
      originalType: z.string().describe('原始类型名'),
      raw: z.record(z.string(), z.unknown()).describe('原始对象，再导出时原样写回'),
    })
    .describe('无法识别的元素。画布不渲染');

  const group: z.ZodType<unknown> = z.lazy(() =>
    z
      .looseObject({
        ...base,
        type: z.literal('group'),
        children: z.array(element).describe('子元素。坐标相对组左上角，必填'),
      })
      .describe('组合。可有缩放、旋转、翻转、斜切')
  );

  const known = z.discriminatedUnion('type', [rect, shape, line, text, image, unknown]);

  const fallback =
    mode === 'lenient'
      ? z
          .looseObject({
            ...base,
            type: z.string().describe('未知类型在宽松加载时按公共几何保留'),
          })
          .describe('宽松模式下保留的未知元素')
      : unknown;

  const element: z.ZodType<unknown> = z.lazy(() => z.union([known, group, fallback]));

  return { rect, shape, line, text, image, unknown, group, element };
}

function createPageSchema(mode: Mode, element: z.ZodType<unknown>) {
  const children =
    mode === 'lenient'
      ? z.array(element).optional().describe('自下而上，末尾在最上层。缺省 []')
      : z.array(element).describe('自下而上，末尾在最上层');
  return z
    .looseObject({
      id: z.string().describe('页 ID，必填'),
      name: z.string().optional().describe('页名'),
      width: z.number().describe('页面宽度，必填'),
      height: z.number().describe('页面高度，必填'),
      background: paintSchema.describe('页面背景，纯色或渐变，必填'),
      children,
      custom: customSchema.optional(),
    })
    .describe('设计稿页面');
}

function createDocumentSchema(mode: Mode) {
  const elements = createElementSchemas(mode);
  const page = createPageSchema(mode, elements.element);
  const fonts =
    mode === 'lenient'
      ? z.array(fontResourceSchema).optional().describe('文档用到的字体。缺省 []')
      : z.array(fontResourceSchema).describe('文档用到的字体');
  return z
    .looseObject({
      schemaVersion: mode === 'lenient' ? schemaVersionLenient : schemaVersionCanonical,
      pages: z.array(page).min(1).describe('页面列表，至少一页'),
      fonts,
      unit: z.string().optional().describe('页面尺寸单位，缺省 px'),
      dpi: z.number().optional().describe('文档 DPI，缺省 72'),
      custom: z.union([customSchema, z.null()]).optional().describe('业务自定义数据，缺省 null'),
    })
    .describe(
      'YDesign 设计稿。坐标原点在页面左上角；旋转绕元素中心顺时针；组内坐标相对组左上角。图片不提供圆角。'
    );
}

export const designSchemaLenient = createDocumentSchema('lenient');
export const designSchemaCanonical = createDocumentSchema('canonical');

export type DesignSchemaLenient = z.infer<typeof designSchemaLenient>;
export type DesignSchemaCanonical = z.infer<typeof designSchemaCanonical>;
