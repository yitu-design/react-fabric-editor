import {
  deepClone,
  parseDocumentInput,
  templateFromPageRecord,
  type DesignDocument as LegacyDesignDocument,
  type PageRecord,
} from '../document/document';
import {
  SCHEMA_VERSION,
  UnsupportedSchemaVersionError,
  normalizeAngle,
  type DesignElement,
  type DesignPage,
  type EditorDocument,
  type GroupElement,
  type ImageFilter,
  type LineElement,
  type Paint,
  type RectElement,
  type ShadowStyle,
  type ShapeElement,
  type ShapeGeometry,
  type TextElement,
  type UnknownElement,
} from './schema';
import { normalizePaint, toLegacyPaint } from './paint';
import { foldTextScale, fromFabricTextStyles, toFabricStyleList } from './text';
import { getLineGeometry } from './line';
import { getPolygonPoints, getStarPoints, movePathToOrigin, shapeGeometryToSvgPath, type PathCommand } from './shapes';
import { roundGeometry } from './geometry';

const SUPPORTED_MAJOR = 2;

function isEditorDocument(input: unknown): input is EditorDocument {
  if (!input || typeof input !== 'object') return false;
  const raw = input as Record<string, unknown>;
  return typeof raw.schemaVersion === 'string' && Array.isArray(raw.pages);
}

function assertSupportedVersion(version: string) {
  const major = Number.parseInt(version.split('.')[0] ?? '', 10);
  if (Number.isNaN(major) || major !== SUPPORTED_MAJOR) {
    throw new UnsupportedSchemaVersionError(version);
  }
}

function legacyShadow(input: unknown): ShadowStyle | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const s = input as Record<string, unknown>;
  return {
    color: typeof s.color === 'string' ? s.color : 'rgb(0,0,0)',
    blur: Number(s.blur) || 0,
    offsetX: Number(s.offsetX) || 0,
    offsetY: Number(s.offsetY) || 0,
  };
}

/** 旧格式虚线为像素值，新模型为描边宽度的倍数 */
function legacyStrokeDash(obj: Record<string, unknown>): number[] | undefined {
  const width = Number(obj.strokeWidth);
  if (!Array.isArray(obj.strokeDashArray) || obj.strokeDashArray.length === 0 || !(width > 0)) return undefined;
  return obj.strokeDashArray.map(n => Number(n) / width);
}

const num = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) ? value : fallback);

/** 旧格式滤镜原样读入；缺少 `type` 的项补成 `unknown`，避免丢掉附加字段 */
function cloneImageFilters(value: unknown): ImageFilter[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const filters: ImageFilter[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const raw = deepClone(item as Record<string, unknown>);
    filters.push({
      ...raw,
      type: typeof raw.type === 'string' && raw.type ? raw.type : 'unknown',
    });
  }
  return filters;
}

/** Fabric 6+ 序列化的类型名首字母大写（`Rect`、`IText`），更早版本为小写或带连字符，统一后再判断 */
const legacyType = (type: unknown) => (typeof type === 'string' ? type.toLowerCase().replace(/-/g, '') : 'unknown');

const legacyPaint = (value: unknown): Paint | undefined => (value ? normalizePaint(value, '#000000') : undefined);

/** Fabric 文字的默认字号 */
const FABRIC_FONT_SIZE = 40;

/** 局部样式中的填充与描边可能是渐变，需与整体样式一样换算格式 */
const convertPaints =
  (convert: (paint: unknown) => unknown) =>
  (style: Record<string, unknown>): Record<string, unknown> => ({
    ...style,
    ...(style.fill ? { fill: convert(style.fill) } : {}),
    ...(style.stroke ? { stroke: convert(style.stroke) } : {}),
  });

const legacyFill = (value: unknown): Paint => (value === null || value === '' ? 'transparent' : normalizePaint(value, '#000000'));

/** 原点名称 → 相对对象中心的比例偏移 */
function originOffset(origin: unknown): number {
  if (typeof origin === 'number') return origin - 0.5;
  return origin === 'center' ? 0 : origin === 'right' || origin === 'bottom' ? 0.5 : -0.5;
}

interface Size {
  width: number;
  height: number;
}

/**
 * 旧格式的 `left/top` 是「含描边外框」上原点位置的坐标，v2 的 `x/y` 则由元素中心推算。
 * 二者在有描边、缩放、旋转时都不相等，必须经由中心点换算。
 */
function legacySkew(obj: Record<string, unknown>): { skewX: number; skewY: number } {
  return { skewX: num(obj.skewX, 0), skewY: num(obj.skewY, 0) };
}

function hasSkew(skewX: number, skewY: number): boolean {
  return Math.abs(skewX) > 1e-4 || Math.abs(skewY) > 1e-4;
}

/** 局部向量经斜切与缩放；顺序与 Fabric 一致 */
function transformLegacyVector(x: number, y: number, scaleX: number, scaleY: number, skewX: number, skewY: number) {
  let px = x;
  let py = y;
  if (skewY) py += Math.tan((skewY * Math.PI) / 180) * px;
  if (skewX) px += Math.tan((skewX * Math.PI) / 180) * py;
  return { x: px * scaleX, y: py * scaleY };
}

function legacyCenter(obj: Record<string, unknown>, size: Size): { x: number; y: number } {
  const strokeWidth = num(obj.strokeWidth, 0);
  const extent = (length: number, scale: number) =>
    obj.strokeUniform ? length * scale + strokeWidth : (length + strokeWidth) * scale;
  const scaleX = Math.abs(num(obj.scaleX, 1));
  const scaleY = Math.abs(num(obj.scaleY, 1));
  const { skewX, skewY } = legacySkew(obj);
  const rad = (num(obj.angle, 0) * Math.PI) / 180;
  let dx: number;
  let dy: number;
  if (!hasSkew(skewX, skewY)) {
    dx = -originOffset(obj.originX) * extent(size.width, scaleX);
    dy = -originOffset(obj.originY) * extent(size.height, scaleY);
  } else {
    const localX = -originOffset(obj.originX) * (obj.strokeUniform ? size.width + strokeWidth / (scaleX || 1) : size.width + strokeWidth);
    const localY = -originOffset(obj.originY) * (obj.strokeUniform ? size.height + strokeWidth / (scaleY || 1) : size.height + strokeWidth);
    ({ x: dx, y: dy } = transformLegacyVector(localX, localY, scaleX, scaleY, skewX, skewY));
  }
  return {
    x: num(obj.left, 0) + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: num(obj.top, 0) + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

function legacySize(obj: Record<string, unknown>, type: string): Size {
  if (type === 'circle') {
    const diameter = num(obj.radius, num(obj.width, 0) / 2) * 2;
    return { width: diameter, height: diameter };
  }
  if (type === 'ellipse') {
    return { width: num(obj.rx, num(obj.width, 0) / 2) * 2, height: num(obj.ry, num(obj.height, 0) / 2) * 2 };
  }
  return { width: num(obj.width, 0), height: num(obj.height, 0) };
}

function legacyGeometry(obj: Record<string, unknown>, type: string, size: Size): ShapeGeometry | null {
  // 由 v2 导出的旧格式附带原始参数，读回后边数、内径比仍可调整
  if (obj.ydesignGeometry && typeof obj.ydesignGeometry === 'object') {
    return deepClone(obj.ydesignGeometry as ShapeGeometry);
  }
  if (type === 'circle' || type === 'ellipse') return { kind: 'ellipse' };
  if (type === 'triangle') return { kind: 'polygon', sides: 3 };
  const viewBox: [number, number] = [size.width || 100, size.height || 100];
  if (type === 'path') {
    const d =
      typeof obj.path === 'string'
        ? obj.path
        : Array.isArray(obj.path)
          ? movePathToOrigin(obj.path as PathCommand[])
              .map(cmd => (Array.isArray(cmd) ? cmd.join(' ') : String(cmd)))
              .join(' ')
          : '';
    return { kind: 'path', d, viewBox };
  }
  if ((type === 'polygon' || type === 'polyline') && Array.isArray(obj.points) && obj.points.length > 1) {
    const commands = (obj.points as { x: number; y: number }[]).map(
      (p, i) => [i === 0 ? 'M' : 'L', num(p.x, 0), num(p.y, 0)] as PathCommand
    );
    if (type === 'polygon') commands.push(['Z']);
    return { kind: 'path', d: movePathToOrigin(commands).map(cmd => cmd.join(' ')).join(' '), viewBox };
  }
  return null;
}

/** 旧编辑器靠 Fabric `clipPath` 显示蒙版；同时保留 `ydesignMask` 供读回 */
function maskToLegacyClipPath(mask: ShapeGeometry, width: number, height: number): Record<string, unknown> {
  const common = { originX: 'center', originY: 'center', left: 0, top: 0, ydesignGeometry: deepClone(mask) };
  if (mask.kind === 'ellipse') return { ...common, type: 'ellipse', rx: width / 2, ry: height / 2, width, height };
  if (mask.kind === 'polygon' || mask.kind === 'star') {
    const points = mask.kind === 'polygon' ? getPolygonPoints(mask.sides, width, height) : getStarPoints(mask.points, mask.innerRatio, width, height);
    return { ...common, type: 'polygon', width, height, points };
  }
  const [boxW, boxH] = mask.viewBox;
  return {
    ...common,
    type: 'path',
    path: mask.d,
    width: boxW,
    height: boxH,
    scaleX: width / (boxW || 1),
    scaleY: height / (boxH || 1),
  };
}

function legacyImageMask(obj: Record<string, unknown>, size: Size): { mask?: ShapeGeometry } {
  if (obj.ydesignMask && typeof obj.ydesignMask === 'object') return { mask: deepClone(obj.ydesignMask as ShapeGeometry) };
  const clip = obj.clipPath;
  if (!clip || typeof clip !== 'object') return {};
  const raw = clip as Record<string, unknown>;
  if (raw.ydesignGeometry && typeof raw.ydesignGeometry === 'object') return { mask: deepClone(raw.ydesignGeometry as ShapeGeometry) };
  const type = legacyType(raw.type);
  const clipSize = legacySize(raw, type);
  const geometry = legacyGeometry(raw, type, clipSize.width && clipSize.height ? clipSize : size);
  return geometry ? { mask: geometry } : {};
}

/** `parent` 为所在组的尺寸：旧格式组内坐标以组中心为原点，v2 以组左上角为原点 */
function legacyObjectToElement(obj: Record<string, unknown>, index: number, parent?: Size): DesignElement {
  const type = legacyType(obj.type);
  const size = legacySize(obj, type);
  const center = legacyCenter(obj, size);
  const rawScaleX = num(obj.scaleX, 1);
  const rawScaleY = num(obj.scaleY, 1);
  const scaleX = Math.abs(rawScaleX);
  const scaleY = Math.abs(rawScaleY);
  const flipX = Boolean(obj.flipX) !== rawScaleX < 0;
  const flipY = Boolean(obj.flipY) !== rawScaleY < 0;
  // 旧格式默认描边、投影随对象一起放大，v2 保存的是最终像素值
  const styleScale = Math.sqrt(scaleX * scaleY);

  const place = (width: number, height: number) => ({
    x: roundGeometry(center.x + (parent ? parent.width / 2 : 0) - width / 2),
    y: roundGeometry(center.y + (parent ? parent.height / 2 : 0) - height / 2),
    width: roundGeometry(width),
    height: roundGeometry(height),
  });

  const shadow = legacyShadow(obj.shadow);
  if (shadow && !(obj.shadow as Record<string, unknown>).nonScaling) {
    shadow.blur *= styleScale;
    shadow.offsetX *= scaleX;
    shadow.offsetY *= scaleY;
  }

  const base = {
    id: typeof obj.id === 'string' && obj.id ? obj.id : `el-${index}`,
    name: typeof obj.name === 'string' ? obj.name : undefined,
    ...place(size.width, size.height),
    rotation: normalizeAngle(num(obj.angle, 0)),
    scaleX,
    scaleY,
    opacity: num(obj.opacity, 1),
    visible: obj.visible !== false,
    locked: Boolean(obj.locked || (obj.lockMovementX && obj.lockMovementY)),
    flipX: flipX || undefined,
    flipY: flipY || undefined,
    ...(hasSkew(num(obj.skewX, 0), 0) ? { skewX: num(obj.skewX, 0) } : {}),
    ...(hasSkew(0, num(obj.skewY, 0)) ? { skewY: num(obj.skewY, 0) } : {}),
    shadow,
  };
  const skewed = hasSkew(num(obj.skewX, 0), num(obj.skewY, 0));
  // 矩形、图形与图片的缩放直接折算进宽高；有斜切时缩放必须留在 scale 上，否则画面会变
  const flattened = skewed ? base : { ...base, ...place(size.width * scaleX, size.height * scaleY), scaleX: 1, scaleY: 1 };
  const stroke = {
    stroke: legacyPaint(obj.stroke),
    strokeWidth:
      typeof obj.strokeWidth === 'number'
        ? roundGeometry(obj.stroke ? obj.strokeWidth * (obj.strokeUniform ? 1 : styleScale) : 0)
        : undefined,
    strokeDash: legacyStrokeDash(obj),
    ...(obj.strokeLineCap === 'round' || obj.strokeLineCap === 'square' ? { strokeCap: obj.strokeLineCap } : {}),
    ...(obj.strokeLineJoin === 'round' || obj.strokeLineJoin === 'bevel' ? { strokeJoin: obj.strokeLineJoin } : {}),
  } as Pick<RectElement, 'stroke' | 'strokeWidth' | 'strokeDash' | 'strokeCap' | 'strokeJoin'>;

  if (type === 'rect') {
    const rect: RectElement = {
      ...flattened,
      ...stroke,
      type: 'rect',
      fill: legacyFill(obj.fill),
      rx: typeof obj.rx === 'number' ? roundGeometry(obj.rx * scaleX) : undefined,
      ry: typeof obj.ry === 'number' ? roundGeometry(obj.ry * scaleY) : undefined,
    };
    return rect;
  }

  if (type === 'line') {
    // 旧格式以包围盒加对角方向表示直线，换算为长度与旋转
    const dx = ((num(obj.x2, 0) - num(obj.x1, 0)) * scaleX) / 2;
    const dy = ((num(obj.y2, 0) - num(obj.y1, 0)) * scaleY * (flipY ? -1 : 1)) / 2;
    const vx = flipX ? -dx : dx;
    const skewedEnd = transformLegacyVector(vx / (scaleX || 1), dy / (scaleY || 1), scaleX, scaleY, num(obj.skewX, 0), num(obj.skewY, 0));
    const rad = (base.rotation * Math.PI) / 180;
    const cx = base.x + base.width / 2;
    const cy = base.y + base.height / 2;
    const ex = skewedEnd.x * Math.cos(rad) - skewedEnd.y * Math.sin(rad);
    const ey = skewedEnd.x * Math.sin(rad) + skewedEnd.y * Math.cos(rad);
    const markers = (obj.ydesignLine ?? {}) as Pick<LineElement, 'startMarker' | 'endMarker'>;
    const { strokeJoin: _join, ...lineStroke } = stroke;
    const line: LineElement = {
      ...base,
      ...lineStroke,
      ...getLineGeometry({ x: cx - ex, y: cy - ey }, { x: cx + ex, y: cy + ey }),
      scaleX: 1,
      scaleY: 1,
      flipX: undefined,
      flipY: undefined,
      skewX: undefined,
      skewY: undefined,
      type: 'line',
      stroke: typeof stroke.stroke === 'string' ? stroke.stroke : (stroke.stroke?.stops[0]?.color ?? '#000000'),
      strokeWidth: stroke.strokeWidth ?? 1,
      ...(markers.startMarker ? { startMarker: markers.startMarker } : {}),
      ...(markers.endMarker ? { endMarker: markers.endMarker } : {}),
    };
    return line;
  }

  const geometry = legacyGeometry(obj, type, size);
  if (geometry) {
    const shape: ShapeElement = { ...flattened, ...stroke, type: 'shape', geometry, fill: legacyFill(obj.fill) };
    return shape;
  }

  if (type === 'textbox' || type === 'itext' || type === 'text') {
    const content = typeof obj.text === 'string' ? obj.text : '';
    const styles = fromFabricTextStyles(obj.styles, content, convertPaints(legacyPaint));
    // 旧文件未开启 strokeUniform 时，局部描边粗细随对象一起放大，换算为文档像素（与整体描边同一规则）
    if (styles && !obj.strokeUniform) {
      for (const range of styles) {
        if (range.style.strokeWidth) range.style.strokeWidth = roundGeometry(range.style.strokeWidth * styleScale);
      }
    }
    const text: TextElement = {
      ...base,
      ...stroke,
      type: 'text',
      text: content,
      fontFamily: typeof obj.fontFamily === 'string' ? obj.fontFamily : 'Times New Roman',
      fontSize: num(obj.fontSize, FABRIC_FONT_SIZE),
      fill: legacyFill(obj.fill),
      ...(obj.fontWeight !== undefined ? { fontWeight: obj.fontWeight as any } : {}),
      ...(obj.fontStyle === 'italic' || obj.fontStyle === 'normal' ? { fontStyle: obj.fontStyle } : {}),
      ...(typeof obj.underline === 'boolean' ? { underline: obj.underline } : {}),
      ...(typeof obj.linethrough === 'boolean' ? { linethrough: obj.linethrough } : {}),
      ...(typeof obj.charSpacing === 'number' ? { charSpacing: obj.charSpacing } : {}),
      textAlign: obj.textAlign as any,
      // 旧编辑器省略的字段按 Fabric 的默认值显示，与 v2 的默认值不同
      lineHeight: num(obj.lineHeight, 1.16),
      splitByGrapheme: Boolean(obj.splitByGrapheme),
      styles,
    };
    if (skewed) return text;
    const folded = foldTextScale({ ...text, ...size }, scaleX, scaleY);
    return { ...text, ...folded, ...place(folded.width, folded.height) };
  }

  if (type === 'image') {
    return {
      ...flattened,
      ...stroke,
      type: 'image',
      src: typeof obj.src === 'string' ? obj.src : '',
      ...(typeof obj.originalSrc === 'string' && obj.originalSrc ? { originalSrc: obj.originalSrc } : {}),
      // 旧格式图片的 width/height 是源图像素（裁剪窗）
      crop:
        typeof obj.cropX === 'number' && typeof obj.cropY === 'number'
          ? { x: obj.cropX, y: obj.cropY, width: size.width, height: size.height }
          : undefined,
      ...legacyImageMask(obj, size),
      filters: cloneImageFilters(obj.filters),
    };
  }

  if (type === 'group' && Array.isArray(obj.objects)) {
    const group: GroupElement = {
      ...base,
      type: 'group',
      children: (obj.objects as Record<string, unknown>[]).map((child, i) => legacyObjectToElement(child, i, size)),
    };
    return group;
  }

  const unknown: UnknownElement = {
    ...base,
    type: 'unknown',
    originalType: typeof obj.type === 'string' ? obj.type : 'unknown',
    raw: deepClone(obj),
  };
  return unknown;
}

function elementToLegacyObject(el: DesignElement, parent?: Size): Record<string, unknown> {
  // 图片在旧格式中以源图像素为宽高，显示尺寸由 scale 体现
  const crop = el.type === 'image' && el.crop?.width && el.crop.height ? el.crop : undefined;
  const width = crop?.width ?? el.width;
  const height = crop?.height ?? el.height;
  const scaleX = (el.scaleX * el.width) / (width || 1) || el.scaleX;
  const scaleY = (el.scaleY * el.height) / (height || 1) || el.scaleY;
  const raw = el.type === 'unknown' ? el.raw : null;
  const strokeWidth = raw ? num(raw.strokeWidth, 0) : 'strokeWidth' in el ? (el.strokeWidth ?? 0) : 0;
  const strokeUniform = raw ? Boolean(raw.strokeUniform) : true;

  // legacyCenter 的逆运算：由中心求「含描边外框」左上角
  const rad = (el.rotation * Math.PI) / 180;
  const halfW = (width * Math.abs(scaleX) + strokeWidth * (strokeUniform ? 1 : Math.abs(scaleX))) / 2;
  const halfH = (height * Math.abs(scaleY) + strokeWidth * (strokeUniform ? 1 : Math.abs(scaleY))) / 2;
  const skewed = hasSkew(el.skewX ?? 0, el.skewY ?? 0);
  const corner = skewed
    ? transformLegacyVector(
        -(width + strokeWidth * (strokeUniform ? 1 / (Math.abs(scaleX) || 1) : 1)) / 2,
        -(height + strokeWidth * (strokeUniform ? 1 / (Math.abs(scaleY) || 1) : 1)) / 2,
        Math.abs(scaleX),
        Math.abs(scaleY),
        el.skewX ?? 0,
        el.skewY ?? 0
      )
    : { x: -halfW, y: -halfH };
  const dx = -corner.x;
  const dy = -corner.y;
  const cx = el.x + el.width / 2 - (parent ? parent.width / 2 : 0);
  const cy = el.y + el.height / 2 - (parent ? parent.height / 2 : 0);

  const base: Record<string, unknown> = {
    id: el.id,
    type: el.type,
    ...(el.name !== undefined ? { name: el.name } : {}),
    originX: 'left',
    originY: 'top',
    left: roundGeometry(cx - dx * Math.cos(rad) + dy * Math.sin(rad)),
    top: roundGeometry(cy - dx * Math.sin(rad) - dy * Math.cos(rad)),
    width,
    height,
    angle: el.rotation,
    scaleX,
    scaleY,
    // 缺省时 Fabric 会按 1 计入外框，导致位置偏移半个像素
    strokeWidth,
    strokeUniform,
    opacity: el.opacity,
    visible: el.visible,
    locked: el.locked,
    ...(el.flipX !== undefined ? { flipX: el.flipX } : {}),
    ...(el.flipY !== undefined ? { flipY: el.flipY } : {}),
    ...(el.skewX ? { skewX: el.skewX } : {}),
    ...(el.skewY ? { skewY: el.skewY } : {}),
    ...(el.shadow ? { shadow: { ...el.shadow, nonScaling: true } } : {}),
  };

  if (el.type === 'unknown') {
    return { ...deepClone(el.raw), ...base, type: el.originalType };
  }

  const stroke =
    'stroke' in el || 'strokeDash' in el
      ? {
          ...(el.stroke !== undefined ? { stroke: toLegacyPaint(el.stroke) } : {}),
          ...('strokeDash' in el && el.strokeDash ? { strokeDashArray: el.strokeDash.map(n => n * strokeWidth) } : {}),
          ...('strokeCap' in el && el.strokeCap ? { strokeLineCap: el.strokeCap } : {}),
          ...('strokeJoin' in el && el.strokeJoin ? { strokeLineJoin: el.strokeJoin } : {}),
        }
      : {};

  if (el.type === 'rect') {
    return {
      ...base,
      ...stroke,
      fill: toLegacyPaint(el.fill, '#000000'),
      ...(el.rx !== undefined ? { rx: el.rx } : {}),
      ...(el.ry !== undefined ? { ry: el.ry } : {}),
    };
  }

  if (el.type === 'line') {
    return {
      ...base,
      ...stroke,
      x1: -el.width / 2,
      y1: 0,
      x2: el.width / 2,
      y2: 0,
      // 旧编辑器没有端点样式，只会显示线身；保留在这里供读回
      ydesignLine: { startMarker: el.startMarker, endMarker: el.endMarker },
    };
  }

  if (el.type === 'shape') {
    const g = el.geometry;
    const style = { ...stroke, fill: toLegacyPaint(el.fill, '#000000') };
    if (g.kind === 'ellipse') {
      return { ...base, ...style, type: 'ellipse', rx: el.width / 2, ry: el.height / 2 };
    }
    if (g.kind === 'polygon' && g.sides === 3) {
      return { ...base, ...style, type: 'triangle' };
    }
    if (g.kind === 'polygon' || g.kind === 'star') {
      const points =
        g.kind === 'polygon'
          ? getPolygonPoints(g.sides, el.width, el.height)
          : getStarPoints(g.points, g.innerRatio, el.width, el.height);
      return { ...base, ...style, type: 'polygon', points, ydesignGeometry: deepClone(g) };
    }
    // Fabric 的 Path 尺寸由路径自身决定，拉伸只能通过 scale 表达
    const [boxW, boxH] = g.viewBox;
    return {
      ...base,
      ...style,
      type: 'path',
      path: g.d,
      width: boxW,
      height: boxH,
      scaleX: (el.scaleX * el.width) / (boxW || 1),
      scaleY: (el.scaleY * el.height) / (boxH || 1),
      ydesignGeometry: deepClone(g),
    };
  }

  if (el.type === 'text') {
    return {
      ...base,
      ...stroke,
      // 与 v2 渲染一致：描边先画、圆角连接；读回时忽略，由渲染器固定
      paintFirst: 'stroke',
      strokeLineJoin: 'round',
      type: 'textbox',
      text: el.text,
      fontFamily: el.fontFamily,
      fontSize: el.fontSize,
      fill: toLegacyPaint(el.fill, '#000000'),
      ...(el.fontWeight !== undefined ? { fontWeight: el.fontWeight } : {}),
      ...(el.fontStyle !== undefined ? { fontStyle: el.fontStyle } : {}),
      ...(el.underline !== undefined ? { underline: el.underline } : {}),
      ...(el.linethrough !== undefined ? { linethrough: el.linethrough } : {}),
      ...(el.charSpacing !== undefined ? { charSpacing: el.charSpacing } : {}),
      ...(el.textAlign !== undefined ? { textAlign: el.textAlign } : {}),
      ...(el.lineHeight !== undefined ? { lineHeight: el.lineHeight } : {}),
      splitByGrapheme: el.splitByGrapheme ?? false,
      ...(el.styles ? { styles: toFabricStyleList(el.styles, el.text, convertPaints(toLegacyPaint)) } : {}),
    };
  }

  if (el.type === 'image') {
    return {
      ...base,
      ...stroke,
      src: el.src,
      ...(el.originalSrc ? { originalSrc: el.originalSrc } : {}),
      ...(el.crop ? { cropX: el.crop.x, cropY: el.crop.y } : {}),
      ...(el.mask ? { ydesignMask: deepClone(el.mask), clipPath: maskToLegacyClipPath(el.mask, width, height) } : {}),
      ...(el.filters ? { filters: deepClone(el.filters) } : {}),
    };
  }

  const size = { width: el.width, height: el.height };
  return { ...base, objects: el.children.map(child => elementToLegacyObject(child, size)) };
}

/** 开发阶段保存的 v2 文档直接存放 Fabric 的 `{ 行: { 列 } }` 局部样式，读入时换成位置范围 */
function upgradeTextStyles(elements: DesignElement[]): void {
  for (const el of elements) {
    if (el.type === 'group') upgradeTextStyles(el.children);
    else if (el.type === 'text' && el.styles && !Array.isArray(el.styles)) {
      el.styles = fromFabricTextStyles(el.styles, el.text, convertPaints(legacyPaint));
      if (!el.styles) delete el.styles;
    }
  }
}

/**
 * 将新版本 EditorDocument 或旧单页/多页/scenes JSON 统一读入为 EditorDocument。
 * 不修改原入参；不支持的 schemaVersion 明确抛 UnsupportedSchemaVersionError。
 */
export function importDocument(input: unknown): { document: EditorDocument; activePageId: string } {
  if (isEditorDocument(input)) {
    assertSupportedVersion(input.schemaVersion);
    const cloned = deepClone(input);
    for (const page of cloned.pages) upgradeTextStyles(page.children);
    return {
      document: cloned,
      activePageId: cloned.pages[0]?.id ?? '',
    };
  }

  const parsed = parseDocumentInput(input);
  if (!parsed) {
    throw new Error('Unrecognized document input format');
  }

  if (parsed.kind === 'template') {
    const objects = deepClone(parsed.template.objects as unknown as Record<string, unknown>[]);
    const workarea = objects.find(o => o.id === 'workarea');
    const width = typeof workarea?.width === 'number' ? workarea.width : 1080;
    const height = typeof workarea?.height === 'number' ? workarea.height : 1080;
    const background = normalizePaint(workarea?.fill, '#ffffff', { width, height });
    const children = objects.filter(o => o.id !== 'workarea' && !o.isGuideline).map((o, i) => legacyObjectToElement(o, i));

    const page: DesignPage = {
      id: 'page-1',
      name: 'Page 1',
      width,
      height,
      background,
      children,
    };

    return {
      document: {
        schemaVersion: SCHEMA_VERSION,
        pages: [page],
        fonts: [],
        unit: 'px',
        dpi: 72,
        custom: null,
      },
      activePageId: page.id,
    };
  }

  const legacyDoc = parsed.doc;
  const pages: DesignPage[] = legacyDoc.pages.map((record, pageIndex) => {
    const tpl = templateFromPageRecord(record, legacyDoc.width, legacyDoc.height);
    const objects = tpl.objects as unknown as Record<string, unknown>[];
    const workarea = objects.find(o => o.id === 'workarea');
    const width = typeof workarea?.width === 'number' ? workarea.width : legacyDoc.width;
    const height = typeof workarea?.height === 'number' ? workarea.height : legacyDoc.height;
    const background = normalizePaint(workarea?.fill, '#ffffff', { width, height });
    const children = objects.filter(o => o.id !== 'workarea' && !o.isGuideline).map((o, i) => legacyObjectToElement(o, i));

    return {
      id: record.id || `page-${pageIndex + 1}`,
      name: record.name,
      width,
      height,
      background,
      children,
    };
  });

  const activePageId =
    pages.some(p => p.id === legacyDoc.activePageId) ? legacyDoc.activePageId : (pages[0]?.id ?? '');

  return {
    document: {
      schemaVersion: SCHEMA_VERSION,
      pages,
      fonts: deepClone((legacyDoc.fonts ?? []) as any),
      unit: legacyDoc.unit ?? 'px',
      dpi: legacyDoc.dpi ?? 72,
      custom: legacyDoc.custom !== undefined ? deepClone(legacyDoc.custom as any) : null,
    },
    activePageId,
  };
}

/**
 * 将 EditorDocument 按 P0 兼容契约还原为旧多页 DesignDocument（含 workarea rect）。
 * 不修改原 document。
 */
export function exportLegacyDocument(
  doc: EditorDocument,
  activePageId?: string
): LegacyDesignDocument {
  const pages: PageRecord[] = doc.pages.map(page => {
    const workarea = {
      id: 'workarea',
      name: 'workarea',
      type: 'rect',
      version: '6.9.1',
      originX: 'left',
      originY: 'top',
      left: 0,
      top: 0,
      width: page.width,
      height: page.height,
      fill: toLegacyPaint(page.background),
      strokeWidth: 0,
      selectable: false,
      hasControls: false,
      evented: false,
      lockMovementX: true,
      lockMovementY: true,
      lockRotation: true,
      lockScalingX: true,
      lockScalingY: true,
    };

    return {
      id: page.id,
      width: page.width,
      height: page.height,
      background: toLegacyPaint(page.background) as any,
      bleed: 0,
      version: '6.9.1',
      objects: [workarea, ...page.children.map(el => elementToLegacyObject(el))],
    };
  });

  const first = doc.pages[0];
  return {
    width: first?.width ?? 1080,
    height: first?.height ?? 1080,
    fonts: deepClone(doc.fonts),
    pages,
    activePageId: activePageId && doc.pages.some(p => p.id === activePageId) ? activePageId : (first?.id ?? ''),
    unit: doc.unit,
    dpi: doc.dpi,
    custom: doc.custom !== undefined ? deepClone(doc.custom) : null,
  };
}
