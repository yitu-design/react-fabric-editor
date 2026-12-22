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
  type Paint,
  type RectElement,
  type ShadowStyle,
  type ShapeElement,
  type UnknownElement,
} from './schema';
import { normalizePaint, toLegacyPaint } from './paint';
import { getPolygonPoints, getStarPoints } from './shapes';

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

function legacyObjectToElement(obj: Record<string, unknown>, index: number): DesignElement {
  const id = typeof obj.id === 'string' && obj.id ? obj.id : `el-${index}`;
  const base = {
    id,
    name: typeof obj.name === 'string' ? obj.name : undefined,
    x: typeof obj.left === 'number' ? obj.left : 0,
    y: typeof obj.top === 'number' ? obj.top : 0,
    width: typeof obj.width === 'number' ? obj.width : 0,
    height: typeof obj.height === 'number' ? obj.height : 0,
    rotation: normalizeAngle(typeof obj.angle === 'number' ? obj.angle : 0),
    scaleX: typeof obj.scaleX === 'number' ? obj.scaleX : 1,
    scaleY: typeof obj.scaleY === 'number' ? obj.scaleY : 1,
    opacity: typeof obj.opacity === 'number' ? obj.opacity : 1,
    visible: obj.visible !== false,
    locked: Boolean(obj.locked || (obj.lockMovementX && obj.lockMovementY)),
    flipX: typeof obj.flipX === 'boolean' ? obj.flipX : undefined,
    flipY: typeof obj.flipY === 'boolean' ? obj.flipY : undefined,
    shadow: legacyShadow(obj.shadow),
  };

  if (obj.type === 'rect') {
    const rect: RectElement = {
      ...base,
      type: 'rect',
      fill: normalizePaint(obj.fill, '#000000'),
      stroke: obj.stroke as Paint | undefined,
      strokeWidth: typeof obj.strokeWidth === 'number' ? obj.strokeWidth : undefined,
      strokeDash: legacyStrokeDash(obj),
      rx: typeof obj.rx === 'number' ? obj.rx : undefined,
      ry: typeof obj.ry === 'number' ? obj.ry : undefined,
    };
    return rect;
  }

  if (obj.type === 'circle' || obj.type === 'ellipse' || obj.type === 'triangle' || obj.type === 'path') {
    const width =
      obj.type === 'circle' && typeof obj.radius === 'number'
        ? obj.radius * 2
        : obj.type === 'ellipse' && typeof obj.rx === 'number'
          ? obj.rx * 2
          : base.width;
    const height =
      obj.type === 'circle' && typeof obj.radius === 'number'
        ? obj.radius * 2
        : obj.type === 'ellipse' && typeof obj.ry === 'number'
          ? obj.ry * 2
          : base.height;
    const pathString =
      typeof obj.path === 'string'
        ? obj.path
        : Array.isArray(obj.path)
          ? (obj.path as unknown[]).map(cmd => (Array.isArray(cmd) ? cmd.join(' ') : String(cmd))).join(' ')
          : '';
    const geometry: ShapeElement['geometry'] =
      obj.type === 'circle' || obj.type === 'ellipse'
        ? { kind: 'ellipse' }
        : obj.type === 'triangle'
          ? { kind: 'polygon', sides: 3 }
          : { kind: 'path', d: pathString, viewBox: [width || 100, height || 100] };
    const shape: ShapeElement = {
      ...base,
      width,
      height,
      type: 'shape',
      geometry,
      fill: normalizePaint(obj.fill, '#000000'),
      stroke: obj.stroke as Paint | undefined,
      strokeWidth: typeof obj.strokeWidth === 'number' ? obj.strokeWidth : undefined,
      strokeDash: legacyStrokeDash(obj),
    };
    return shape;
  }

  if (obj.type === 'textbox' || obj.type === 'i-text' || obj.type === 'text') {
    return {
      ...base,
      type: 'text',
      text: typeof obj.text === 'string' ? obj.text : '',
      fontFamily: typeof obj.fontFamily === 'string' ? obj.fontFamily : 'Arial',
      fontSize: typeof obj.fontSize === 'number' ? obj.fontSize : 16,
      fill: normalizePaint(obj.fill, '#000000'),
      textAlign: obj.textAlign as any,
      lineHeight: typeof obj.lineHeight === 'number' ? obj.lineHeight : undefined,
      styles: obj.styles && typeof obj.styles === 'object' ? deepClone(obj.styles as Record<string, unknown>) : undefined,
    };
  }

  if (obj.type === 'image') {
    return {
      ...base,
      type: 'image',
      src: typeof obj.src === 'string' ? obj.src : '',
      crop:
        typeof obj.cropX === 'number' && typeof obj.cropY === 'number'
          ? { x: obj.cropX, y: obj.cropY, width: base.width, height: base.height }
          : undefined,
      filters: Array.isArray(obj.filters) ? deepClone(obj.filters as Record<string, unknown>[]) : undefined,
      stroke: obj.stroke as Paint | undefined,
      strokeWidth: typeof obj.strokeWidth === 'number' ? obj.strokeWidth : undefined,
      strokeDash: legacyStrokeDash(obj),
    };
  }

  if (obj.type === 'group' && Array.isArray(obj.objects)) {
    const group: GroupElement = {
      ...base,
      type: 'group',
      children: (obj.objects as Record<string, unknown>[]).map((child, i) => legacyObjectToElement(child, i)),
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

function elementToLegacyObject(el: DesignElement): Record<string, unknown> {
  if (el.type === 'unknown') {
    return {
      ...deepClone(el.raw),
      id: el.id,
      left: el.x,
      top: el.y,
      width: el.width,
      height: el.height,
      angle: el.rotation,
      scaleX: el.scaleX,
      scaleY: el.scaleY,
      opacity: el.opacity,
      visible: el.visible,
      locked: el.locked,
    };
  }

  const base: Record<string, unknown> = {
    id: el.id,
    type: el.type,
    ...(el.name !== undefined ? { name: el.name } : {}),
    left: el.x,
    top: el.y,
    width: el.width,
    height: el.height,
    angle: el.rotation,
    scaleX: el.scaleX,
    scaleY: el.scaleY,
    opacity: el.opacity,
    visible: el.visible,
    locked: el.locked,
    ...(el.flipX !== undefined ? { flipX: el.flipX } : {}),
    ...(el.flipY !== undefined ? { flipY: el.flipY } : {}),
    ...(el.shadow ? { shadow: { ...el.shadow, nonScaling: true } } : {}),
  };

  if (el.type === 'rect') {
    return {
      ...base,
      fill: toLegacyPaint(el.fill, '#000000'),
      ...(el.stroke !== undefined ? { stroke: toLegacyPaint(el.stroke) } : {}),
      ...(el.strokeWidth !== undefined ? { strokeWidth: el.strokeWidth } : {}),
      ...(el.strokeDash ? { strokeDashArray: el.strokeDash.map(n => n * (el.strokeWidth ?? 0)) } : {}),
      ...(el.rx !== undefined ? { rx: el.rx } : {}),
      ...(el.ry !== undefined ? { ry: el.ry } : {}),
    };
  }

  if (el.type === 'shape') {
    const style = {
      fill: toLegacyPaint(el.fill, '#000000'),
      ...(el.stroke !== undefined ? { stroke: toLegacyPaint(el.stroke) } : {}),
      ...(el.strokeWidth !== undefined ? { strokeWidth: el.strokeWidth } : {}),
      ...(el.strokeDash ? { strokeDashArray: el.strokeDash.map(n => n * (el.strokeWidth ?? 0)) } : {}),
    };
    const g = el.geometry;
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
      return { ...base, ...style, type: 'polygon', points };
    }
    return { ...base, ...style, type: 'path', path: g.d };
  }

  if (el.type === 'text') {
    return {
      ...base,
      type: 'textbox',
      text: el.text,
      fontFamily: el.fontFamily,
      fontSize: el.fontSize,
      fill: toLegacyPaint(el.fill, '#000000'),
      ...(el.textAlign !== undefined ? { textAlign: el.textAlign } : {}),
      ...(el.lineHeight !== undefined ? { lineHeight: el.lineHeight } : {}),
      ...(el.styles !== undefined ? { styles: deepClone(el.styles) } : {}),
    };
  }

  if (el.type === 'image') {
    return {
      ...base,
      type: 'image',
      src: el.src,
      ...(el.crop ? { cropX: el.crop.x, cropY: el.crop.y } : {}),
      ...(el.filters ? { filters: deepClone(el.filters) } : {}),
      ...(el.stroke !== undefined ? { stroke: toLegacyPaint(el.stroke) } : {}),
      ...(el.strokeWidth !== undefined ? { strokeWidth: el.strokeWidth } : {}),
      ...(el.strokeDash ? { strokeDashArray: el.strokeDash.map(n => n * (el.strokeWidth ?? 0)) } : {}),
    };
  }

  return {
    ...base,
    objects: el.children.map(elementToLegacyObject),
  };
}

/**
 * 将新版本 EditorDocument 或旧单页/多页/scenes JSON 统一读入为 EditorDocument。
 * 不修改原入参；不支持的 schemaVersion 明确抛 UnsupportedSchemaVersionError。
 */
export function importDocument(input: unknown): { document: EditorDocument; activePageId: string } {
  if (isEditorDocument(input)) {
    assertSupportedVersion(input.schemaVersion);
    const cloned = deepClone(input);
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
    const children = objects.filter(o => o.id !== 'workarea' && !o.isGuideline).map(legacyObjectToElement);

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
    const children = objects.filter(o => o.id !== 'workarea' && !o.isGuideline).map(legacyObjectToElement);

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
      objects: [workarea, ...page.children.map(elementToLegacyObject)],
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
