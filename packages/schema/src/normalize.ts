import type {
  DesignDocument,
  DesignElement,
  DesignPage,
  FontResource,
  GroupElement,
} from './types.js';

function withBaseDefaults<T extends Record<string, unknown>>(element: T): T {
  return {
    ...element,
    rotation: typeof element.rotation === 'number' ? element.rotation : 0,
    scaleX: typeof element.scaleX === 'number' ? element.scaleX : 1,
    scaleY: typeof element.scaleY === 'number' ? element.scaleY : 1,
    opacity: typeof element.opacity === 'number' ? element.opacity : 1,
    visible: typeof element.visible === 'boolean' ? element.visible : true,
    locked: typeof element.locked === 'boolean' ? element.locked : false,
  };
}

function normalizeElement(element: DesignElement): DesignElement {
  const next = withBaseDefaults(element as unknown as Record<string, unknown>) as unknown as DesignElement;
  if (next.type === 'group') {
    const group = next as GroupElement;
    return {
      ...group,
      children: (group.children ?? []).map(normalizeElement),
    };
  }
  if (next.type === 'line') {
    return { ...next, height: 0 };
  }
  if (next.type === 'text') {
    return {
      ...next,
      lineHeight: next.lineHeight ?? 1.2,
    };
  }
  return next;
}

function normalizePage(page: DesignPage): DesignPage {
  return {
    ...page,
    children: (page.children ?? []).map(normalizeElement),
  };
}

function normalizeFont(font: FontResource): FontResource {
  return {
    ...font,
    name: font.name ?? font.fontFamily,
  };
}

/**
 * 只补文档已规定的缺省值，不改字段含义，也不做旧 Fabric JSON 迁移。
 */
export function normalizeDesign(input: DesignDocument): DesignDocument {
  return {
    ...input,
    pages: input.pages.map(normalizePage),
    fonts: (input.fonts ?? []).map(normalizeFont),
    unit: input.unit ?? 'px',
    dpi: input.dpi ?? 72,
    custom: input.custom === undefined ? null : input.custom,
  };
}
