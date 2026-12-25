/**
 * @ydesign/core/headless
 *
 * 无 Fabric 依赖的编辑器内核入口。
 * 提供：纯文档读写、实例级 Store/Selector 订阅、原子事务、命令系统、插件运行时与 Renderer 注入接口。
 */

import { deepClone } from './document/document';
import { TypedEventEmitter } from './events/typed-emitter';
import { inspectPageExport, type ExportInspection } from './models/export';
import { resizeFromTopLeft } from './models/geometry';
import { importDocument } from './models/document-io';
import { TEXT_LAYOUT_KEYS } from './models/text';
import {
  GEOMETRY_EPSILON,
  createEmptyDocument,
  createRectElement,
  normalizeAngle,
  type DesignElement,
  type DesignPage,
  type EditorDocument,
  type Paint,
} from './models/schema';
import { PluginManager } from './plugin/manager';
import type { CoreEvents, EditorCommands, EditorPlugin, TransactionDraft, TransactionOptions } from './plugin/types';
import { createEditingPlugin } from './plugins/editing';
import { createFabricEffectsPlugin } from './plugins/fabric-effects';
import { createFontsPlugin, type FontsPluginOptions } from './plugins/fonts';
import { createGuidesPlugin } from './plugins/guides';
import { createHistoryPlugin, type HistoryPluginOptions } from './plugins/history';
import { createHotkeysPlugin, type HotkeysPluginOptions } from './plugins/hotkeys';
import { createShapesPlugin } from './plugins/shapes';
import { createTextPlugin } from './plugins/text';
import { createViewportPlugin, type ViewportPluginOptions } from './plugins/viewport';
import { computeRotationPatches, selectSelectionAngle } from './plugins/transform';
import type { ChangeSet, DocumentChange, ExportImageOptions, ExportSvgOptions, Renderer, RendererInput, Viewport } from './renderer/types';
import {
  EditorStore,
  type EditorSnapshot,
  type EqualityFn,
  type OverlayState,
  type Selector,
  type StoreListener,
} from './store/editor-store';
import { copyDocument, shareUnchanged } from './store/structural-sharing';

export * from './models/schema';
export { importDocument } from './models/document-io';
export * from './renderer/types';
export * from './store/editor-store';
export * from './plugin/types';
export { createHistoryPlugin, type HistoryPluginOptions } from './plugins/history';
export { createEditingPlugin, type AlignMode, type ArrangeMode, type DistributeDirection, type FlipDirection } from './plugins/editing';
export { createFabricEffectsPlugin } from './plugins/fabric-effects';
export { createFontsPlugin, type FontsPluginOptions } from './plugins/fonts';
export { createGuidesPlugin } from './plugins/guides';
export { createHotkeysPlugin, type HotkeyHandler, type HotkeysPluginOptions } from './plugins/hotkeys';
export { createShapesPlugin } from './plugins/shapes';
export { createTextPlugin } from './plugins/text';
export { createViewportPlugin, type ViewportPluginOptions } from './plugins/viewport';
export { getSupportedStyles, type StyleKey, type StylePatch } from './models/style';
export {
  SHAPE_PARAM_RANGE,
  SHAPE_PRESETS,
  getPolygonPoints,
  getShapePreview,
  getStarPoints,
  shapeGeometryToSvgPath,
  type Point2D,
  type ShapeGeometryPatch,
  type ShapePreset,
} from './models/shapes';
export { getLineDrawing, getLineEndpoints, getLineGeometry, type LineDrawing, type LineProps } from './models/line';
export { getDrawBox, type DrawBox, type DrawBoxOptions, type DrawTool } from './models/draw';
export {
  DEFAULT_EXPORT_INSPECT_MAX_SIDE,
  DEFAULT_EXPORT_MAX_AREA,
  DEFAULT_MIN_IMAGE_DPI,
  inspectPageExport,
  resolveExportDimensions,
  resolveExportStrategy,
  scaleCropForOriginal,
  toInches,
  type ExportBudget,
  type ExportDimensions,
  type ExportInspection,
  type ExportPhysicalSize,
  type ExportStrategy,
  type LowResolutionImage,
  type PhysicalUnit,
} from './models/export';
export { getElementBounds, getElementCorners, resizeFromTopLeft, unionBounds, type Bounds } from './models/geometry';
export { collectFontFamilies, getFontSources, listFonts, type FontFaceSource, type FontOption } from './models/fonts';
export {
  applyTextStyle,
  getTextStyle,
  isTextToggleOn,
  type TextCharKey,
  type TextEditingState,
  type TextRange,
  type TextStylePatch,
  type TextStyleSnapshot,
  type TextToggle,
} from './models/text';
export {
  gradientToFabricOptions,
  isGradientPaint,
  normalizeGradientPaint,
  normalizePaint,
  paintHasAlpha,
  parseColorAlpha,
} from './models/paint';
export {
  computeRotationPatches,
  getElementCenter,
  getGroupCenter,
  rotatePointAround,
  selectSelectionAngle,
} from './plugins/transform';

export interface DefaultPluginsConfig {
  history?: boolean | HistoryPluginOptions;
  editing?: boolean;
  shapes?: boolean;
  text?: boolean;
  fonts?: boolean | FontsPluginOptions;
  guides?: boolean;
  hotkeys?: boolean | HotkeysPluginOptions;
  viewport?: boolean | ViewportPluginOptions;
}

export interface CreateEditorOptions {
  width?: number;
  height?: number;
  background?: Paint;
  document?: EditorDocument;
  renderer?: Renderer;
  defaultPlugins?: boolean | DefaultPluginsConfig;
  plugins?: readonly EditorPlugin[];
}

export interface HeadlessEditor {
  readonly commands: EditorCommands;
  getState(): EditorSnapshot;
  subscribe(listener: StoreListener): () => void;
  subscribe<T>(
    selector: Selector<T>,
    listener: (value: T, prevValue: T) => void,
    equalityFn?: EqualityFn<T>
  ): () => void;
  on<Key extends keyof CoreEvents>(type: Key, listener: (payload: CoreEvents[Key]) => void): () => void;
  transaction(fn: (tx: TransactionDraft) => void, options?: TransactionOptions): void;
  select(ids: readonly string[]): void;
  setActivePage(pageId: string): void;
  setViewport(viewport: Viewport): void;
  loadDocument(input: unknown): void;
  toJSON(): EditorDocument;
  mount(container: HTMLElement): () => void;
  getInstalledPlugins(): string[];
  destroy(): Promise<void>;
}

function resolveDefaultPlugins(config: CreateEditorOptions['defaultPlugins']): EditorPlugin[] {
  if (config === false) return [];
  const opts = typeof config === 'object' ? config : {};
  const list: EditorPlugin[] = [];
  if (opts.history !== false) {
    list.push(createHistoryPlugin(typeof opts.history === 'object' ? opts.history : undefined));
  }
  if (opts.editing !== false) {
    list.push(createEditingPlugin());
  }
  if (opts.shapes !== false) {
    list.push(createShapesPlugin());
  }
  if (opts.text !== false) {
    list.push(createTextPlugin());
  }
  if (opts.fonts !== false) {
    list.push(createFontsPlugin(typeof opts.fonts === 'object' ? opts.fonts : undefined));
  }
  if (opts.guides !== false) {
    list.push(createGuidesPlugin());
  }
  if (opts.viewport !== false) {
    list.push(createViewportPlugin(typeof opts.viewport === 'object' ? opts.viewport : undefined));
  }
  if (opts.hotkeys !== false) {
    list.push(createHotkeysPlugin(typeof opts.hotkeys === 'object' ? opts.hotkeys : undefined));
  }
  return list;
}

export function createEditor(options: CreateEditorOptions = {}): HeadlessEditor {
  const initialDoc = options.document
    ? deepClone(options.document)
    : createEmptyDocument({
        width: options.width,
        height: options.height,
        background: options.background,
      });

  const store = new EditorStore({
    document: initialDoc,
    session: {
      activePageId: initialDoc.pages[0]?.id ?? '',
      selectionIds: [],
      viewport: { zoom: 1, x: 0, y: 0 },
      tool: 'select',
    },
    preview: {
      active: false,
      transforms: [],
    },
    history: {
      canUndo: false,
      canRedo: false,
    },
    revision: 0,
  });

  const emitter = new TypedEventEmitter<CoreEvents>();
  const pluginManager = new PluginManager();
  const renderer = options.renderer ?? null;
  let offRendererInput: (() => void) | null = null;
  let destroyed = false;
  const normalizers = new Set<(doc: EditorDocument) => DocumentChange[]>();
  const normalizeDocument = (doc: EditorDocument) => [...normalizers].flatMap(normalize => normalize(doc));

  const findPage = (doc: EditorDocument, pageId?: string): DesignPage => {
    const id = pageId ?? store.getState().session.activePageId;
    const page = doc.pages.find(p => p.id === id);
    if (!page) {
      throw new Error(`Page "${id}" not found`);
    }
    return page;
  };

  const commitDocument = (
    draftDoc: EditorDocument,
    changes: DocumentChange[],
    source: ChangeSet['source'],
    extra: { history?: { canUndo: boolean; canRedo: boolean }; mergeKey?: string } = {}
  ) => {
    const prevSnapshot = store.getState();
    const nextDoc = shareUnchanged(prevSnapshot.document, draftDoc);
    const { session } = prevSnapshot;
    const nextRevision = prevSnapshot.revision + 1;

    // 当前页被移除时切到相邻页；选区只保留当前页上仍存在的元素
    const prevIndex = prevSnapshot.document.pages.findIndex(p => p.id === session.activePageId);
    const activePage =
      nextDoc.pages.find(p => p.id === session.activePageId) ?? nextDoc.pages[Math.max(0, prevIndex - 1)] ?? nextDoc.pages[0];
    const activePageId = activePage?.id ?? '';
    const pageSwitched = activePageId !== session.activePageId;
    const selectionIds = pageSwitched
      ? []
      : session.selectionIds.filter(id => activePage?.children.some(el => el.id === id));
    const selectionChanged = selectionIds.length !== session.selectionIds.length;

    store.setState(prev => ({
      ...prev,
      document: nextDoc,
      session:
        pageSwitched || selectionChanged || source === 'history'
          ? {
              ...prev.session,
              activePageId,
              selectionIds: selectionChanged ? selectionIds : prev.session.selectionIds,
              selectionAngle: 0,
            }
          : prev.session,
      history: extra.history ?? prev.history,
      revision: nextRevision,
    }));

    // 渲染器只展示当前页，其他页的变更不下发
    if (pageSwitched && activePage) {
      renderer?.setSelection([]);
      renderer?.render(deepClone(activePage));
    } else {
      const visible = changes.filter(change => 'pageId' in change && change.pageId === activePageId);
      if (visible.length > 0) renderer?.applyChanges({ revision: nextRevision, source, changes: visible });
      if (selectionChanged) renderer?.setSelection(selectionIds);
    }

    emitter.emit('document:changed', {
      revision: nextRevision,
      source,
      changes,
      previousDocument: prevSnapshot.document,
      document: nextDoc,
      mergeKey: extra.mergeKey,
    });
    if (pageSwitched) emitter.emit('page:changed', { pageId: activePageId });
    if (selectionChanged) emitter.emit('selection:changed', { ids: selectionIds });
  };

  /**
   * 文字高度由排版决定：用渲染器测量并返回需要修正的几何字段，保持左上角不动。
   * 没有渲染器（如服务端）时保留文档中的数值，挂载后再修正。
   */
  const getLayoutPatch = (el: DesignElement): Partial<DesignElement> | null => {
    if (el.type === 'group') {
      const patches = el.children.map(getLayoutPatch);
      return patches.some(Boolean) ? { children: el.children.map((child, i) => ({ ...child, ...patches[i] }) as DesignElement) } : null;
    }
    const size = el.type === 'text' ? renderer?.measureText?.(el) : null;
    if (!size || (Math.abs(size.width - el.width) <= GEOMETRY_EPSILON && Math.abs(size.height - el.height) <= GEOMETRY_EPSILON)) return null;
    return resizeFromTopLeft(el, size.width, size.height);
  };

  /** 修正整个文档的文字尺寸（替换传入文档中的元素，不改原元素），返回对应的变更 */
  const layoutDocument = (doc: EditorDocument): DocumentChange[] =>
    doc.pages.flatMap(page =>
      page.children.flatMap((el, i): DocumentChange[] => {
        const patch = getLayoutPatch(el);
        if (!patch) return [];
        page.children[i] = { ...el, ...patch } as DesignElement;
        return [{ type: 'element:update', pageId: page.id, id: el.id, patch }];
      })
    );

  const syncTextLayout = () => {
    const doc = copyDocument(store.getState().document);
    const changes = layoutDocument(doc);
    if (changes.length > 0) commitDocument(doc, changes, 'layout');
  };

  /** 事务中新增或改动过排版的元素 */
  const collectLayoutTargets = (doc: EditorDocument, changes: readonly DocumentChange[]) => {
    const targets = new Map<string, { pageId: string; id: string }>();
    for (const change of changes) {
      if (!('pageId' in change)) continue;
      const ids =
        change.type === 'page:replace'
          ? change.page.children.map(el => el.id)
          : change.type === 'element:add'
            ? [change.element.id]
            : change.type === 'element:update' && ('children' in change.patch || TEXT_LAYOUT_KEYS.some(key => key in change.patch))
              ? [change.id]
              : [];
      for (const id of ids) targets.set(`${change.pageId}/${id}`, { pageId: change.pageId, id });
    }
    return [...targets.values()].flatMap(({ pageId, id }) => {
      const element = doc.pages.find(p => p.id === pageId)?.children.find(el => el.id === id);
      return element ? [{ pageId, element }] : [];
    });
  };

  const transaction = (fn: (tx: TransactionDraft) => void, options?: TransactionOptions) => {
    const workingDoc = copyDocument(store.getState().document);
    const changes: DocumentChange[] = [];

    const draft: TransactionDraft = {
      addElement(element, pageId, index) {
        const page = findPage(workingDoc, pageId);
        const cloned = deepClone(element);
        if (typeof index === 'number' && index >= 0 && index <= page.children.length) {
          page.children.splice(index, 0, cloned);
        } else {
          page.children.push(cloned);
        }
        changes.push({ type: 'element:add', pageId: page.id, element: cloned, index });
      },
      updateElement(id, patch, pageId) {
        const page = findPage(workingDoc, pageId);
        const idx = page.children.findIndex(el => el.id === id);
        if (idx < 0) {
          throw new Error(`Element "${id}" not found on page "${page.id}"`);
        }
        const normalizedPatch =
          typeof patch.rotation === 'number' ? { ...patch, rotation: normalizeAngle(patch.rotation) } : patch;
        const next = { ...page.children[idx], ...deepClone(normalizedPatch) } as Record<string, unknown>;
        // JSON 克隆会丢弃 undefined；显式传入 undefined 表示删除该字段（如重置裁剪）
        for (const [key, value] of Object.entries(normalizedPatch)) {
          if (value === undefined) delete next[key];
        }
        page.children[idx] = next as unknown as DesignElement;
        changes.push({ type: 'element:update', pageId: page.id, id, patch: normalizedPatch });
      },
      removeElement(id, pageId) {
        const page = findPage(workingDoc, pageId);
        const idx = page.children.findIndex(el => el.id === id);
        if (idx < 0) return;
        page.children.splice(idx, 1);
        changes.push({ type: 'element:remove', pageId: page.id, id });
      },
      reorderElement(id, toIndex, pageId) {
        const page = findPage(workingDoc, pageId);
        const fromIndex = page.children.findIndex(el => el.id === id);
        if (fromIndex < 0) return;
        const clamped = Math.max(0, Math.min(page.children.length - 1, toIndex));
        if (fromIndex === clamped) return;
        const [item] = page.children.splice(fromIndex, 1);
        page.children.splice(clamped, 0, item);
        changes.push({ type: 'page:replace', pageId: page.id, page: deepClone(page) });
      },
      addPage(page, index) {
        const cloned = deepClone(page);
        if (typeof index === 'number' && index >= 0 && index <= workingDoc.pages.length) {
          workingDoc.pages.splice(index, 0, cloned);
        } else {
          workingDoc.pages.push(cloned);
        }
        changes.push({ type: 'page:replace', pageId: cloned.id, page: cloned });
      },
      updatePage(pageId, patch) {
        const page = findPage(workingDoc, pageId);
        Object.assign(page, deepClone(patch));
        changes.push({ type: 'page:replace', pageId: page.id, page: deepClone(page) });
      },
      removePage(pageId) {
        if (workingDoc.pages.length <= 1) return;
        const idx = workingDoc.pages.findIndex(p => p.id === pageId);
        if (idx < 0) return;
        workingDoc.pages.splice(idx, 1);
        const fallback = workingDoc.pages[Math.max(0, idx - 1)];
        if (fallback) {
          changes.push({ type: 'page:replace', pageId: fallback.id, page: deepClone(fallback) });
        }
      },
      movePage(fromIndex, toIndex) {
        if (fromIndex < 0 || fromIndex >= workingDoc.pages.length) return;
        const clamped = Math.max(0, Math.min(workingDoc.pages.length - 1, toIndex));
        if (fromIndex === clamped) return;
        const [page] = workingDoc.pages.splice(fromIndex, 1);
        workingDoc.pages.splice(clamped, 0, page);
        changes.push({ type: 'page:replace', pageId: page.id, page: deepClone(page) });
      },
      setDocumentSettings({ unit = workingDoc.unit, dpi = workingDoc.dpi }) {
        if (unit === workingDoc.unit && dpi === workingDoc.dpi) return;
        if (unit !== undefined && !unit.trim()) throw new Error('Invalid document unit');
        if (dpi !== undefined && (!Number.isFinite(dpi) || dpi <= 0)) throw new Error('Invalid document DPI');
        if (unit !== undefined) workingDoc.unit = unit;
        if (dpi !== undefined) workingDoc.dpi = dpi;
        changes.push({ type: 'document:settings', unit, dpi });
      },
      setFonts(fonts) {
        workingDoc.fonts = deepClone([...fonts]);
        changes.push({ type: 'fonts:replace', fonts: workingDoc.fonts });
      },
    };

    // 若 fn 抛错，workingDoc 直接丢弃，保证原子回滚
    fn(draft);
    if (changes.length > 0) changes.push(...normalizeDocument(workingDoc));
    // 先注册字体再测量文字
    if (changes.some(change => change.type === 'fonts:replace')) renderer?.registerFonts?.(workingDoc.fonts);
    for (const { pageId, element } of collectLayoutTargets(workingDoc, changes)) {
      const patch = getLayoutPatch(element);
      if (patch) draft.updateElement(element.id, patch, pageId);
    }

    if (changes.length === 0) return;
    commitDocument(workingDoc, changes, 'command', { mergeKey: options?.mergeKey });
  };

  const select = (ids: readonly string[]) => {
    const prevIds = store.getState().session.selectionIds;
    if (prevIds.length === ids.length && prevIds.every((id, i) => id === ids[i])) return;
    const nextIds = [...ids];
    store.setState(prev => ({
      ...prev,
      session: { ...prev.session, selectionIds: nextIds, selectionAngle: 0 },
    }));
    renderer?.setSelection(nextIds);
    emitter.emit('selection:changed', { ids: nextIds });
  };

  const setActivePage = (pageId: string) => {
    const state = store.getState();
    const target = state.document.pages.find(p => p.id === pageId);
    if (!target || state.session.activePageId === pageId) return;
    store.setState(prev => ({
      ...prev,
      session: { ...prev.session, activePageId: pageId, selectionIds: [], selectionAngle: 0 },
      preview: { active: false, transforms: [] },
    }));
    renderer?.setSelection([]);
    renderer?.render(deepClone(target));
    emitter.emit('page:changed', { pageId });
    if (state.session.selectionIds.length > 0) emitter.emit('selection:changed', { ids: [] });
  };

  const setOverlay = (patch: Partial<OverlayState>) => {
    store.setState(prev => ({
      ...prev,
      session: {
        ...prev.session,
        overlay: {
          showRuler: prev.session.overlay?.showRuler ?? false,
          snapEnabled: prev.session.overlay?.snapEnabled ?? true,
          guides: prev.session.overlay?.guides ?? [],
          ...patch,
        },
      },
    }));
  };

  const setViewport = (viewport: Viewport) => {
    const prevVp = store.getState().session.viewport;
    if (prevVp.zoom === viewport.zoom && prevVp.x === viewport.x && prevVp.y === viewport.y) return;
    const nextVp = { ...viewport };
    store.setState(prev => ({
      ...prev,
      session: { ...prev.session, viewport: nextVp },
    }));
    renderer?.setViewport(nextVp);
    emitter.emit('viewport:changed', nextVp);
  };

  const handleRendererInput = (input: RendererInput) => {
    if (destroyed) return;
    if (input.type === 'selection:change') {
      select(input.ids);
      return;
    }
    if (input.type === 'transform:start') {
      store.setState(prev => ({ ...prev, preview: { active: true, transforms: [] } }));
      return;
    }
    if (input.type === 'transform:preview') {
      store.setState(prev => ({ ...prev, preview: { active: true, transforms: [...input.updates] } }));
      return;
    }
    if (input.type === 'transform:cancel') {
      store.setState(prev => ({ ...prev, preview: { active: false, transforms: [] } }));
      return;
    }
    if (input.type === 'transform:commit') {
      store.setState(prev => ({ ...prev, preview: { active: false, transforms: [] } }));
      transaction(tx => {
        for (const update of input.updates) {
          const { id, ...patch } = update;
          tx.updateElement(id, patch);
        }
      });
      return;
    }
    if (input.type === 'text:commit') {
      const { type: _type, id, finished, ...patch } = input;
      transaction(
        tx => {
          // 空文字在画布上看不见也选不中
          if (finished && input.text === '') tx.removeElement(id);
          else tx.updateElement(id, patch as Partial<DesignElement>);
        },
        // 连续输入合并为一条历史
        { mergeKey: `text-input:${id}` }
      );
      return;
    }
    if (input.type === 'text:editing') {
      setOverlay({ textEditing: input.editing });
      return;
    }
    if (input.type === 'text:layout') {
      syncTextLayout();
      return;
    }
    if (input.type === 'font:error') {
      emitter.emit('font:error', { fontFamily: input.fontFamily, cause: input.cause });
      return;
    }
    if (input.type === 'viewport:change') {
      setViewport(input.viewport);
      return;
    }
    if (input.type === 'wheel') {
      emitter.emit('input:wheel', input);
    }
  };

  // 内置基础核心命令插件（可被其他插件依赖）
  const coreCommandsPlugin: EditorPlugin = {
    name: 'core-commands',
    setup(ctx) {
      ctx.registerCommand('addRect', props => {
        transaction(tx => {
          tx.addElement(createRectElement(props));
        });
      });
      ctx.registerCommand('updateElement', (id: string, patch: Partial<DesignElement>) => {
        transaction(tx => {
          tx.updateElement(id, patch);
        });
      });
      ctx.registerCommand('removeElement', (id: string) => {
        transaction(tx => {
          tx.removeElement(id);
        });
      });
      ctx.registerCommand('select', (ids: readonly string[]) => {
        select(ids);
      });
      ctx.registerCommand('rotateSelection', (angle: number) => {
        const state = store.getState();
        const page = state.document.pages.find(p => p.id === state.session.activePageId);
        if (!page) return;
        const selected = state.session.selectionIds
          .map(id => page.children.find(el => el.id === id))
          .filter((el): el is DesignElement => Boolean(el));
        if (selected.length === 0) return;

        const patches = computeRotationPatches(selected, angle, state.session.selectionAngle ?? 0);
        if (patches.length === 0) return;

        transaction(tx => {
          for (const patch of patches) {
            tx.updateElement(patch.id, { x: patch.x, y: patch.y, rotation: patch.rotation });
          }
        });
        if (patches.length > 1) {
          store.setState(prev => ({
            ...prev,
            session: { ...prev.session, selectionAngle: normalizeAngle(angle) },
          }));
        }
      });
      ctx.registerCommand('moveSelection', (dx: number, dy: number, mergeKey?: string) => {
        const state = store.getState();
        const page = state.document.pages.find(p => p.id === state.session.activePageId);
        if (!page) return;
        const unlocked = state.session.selectionIds
          .map(id => page.children.find(el => el.id === id))
          .filter((el): el is DesignElement => Boolean(el && !el.locked));
        if (unlocked.length === 0) return;

        transaction(
          tx => {
            for (const el of unlocked) {
              tx.updateElement(el.id, { x: el.x + dx, y: el.y + dy });
            }
          },
          mergeKey ? { mergeKey } : undefined
        );
      });
      ctx.registerCommand('exportJSON', (options?: { pretty?: boolean }): string => {
        const doc = deepClone(store.getState().document);
        return JSON.stringify(doc, null, options?.pretty === false ? undefined : 2);
      });
      ctx.registerCommand('importJSON', (input: string | unknown): { pageCount: number; elementCount: number } => {
        const parsed = typeof input === 'string' ? JSON.parse(input) : input;
        loadDocument(parsed);
        const doc = store.getState().document;
        const elementCount = doc.pages.reduce((sum, p) => sum + p.children.length, 0);
        return { pageCount: doc.pages.length, elementCount };
      });
      // 缺省导出当前页；传 pageId 可导出任意页，不需要先切换过去
      ctx.registerCommand('exportImage', async (options: ExportImageOptions & { pageId?: string } = {}): Promise<Blob> => {
        if (!renderer?.exportImage) throw new Error('Current renderer does not support exportImage');
        const { pageId, ...rest } = options;
        return renderer.exportImage(deepClone(findPage(store.getState().document, pageId)), rest);
      });
      ctx.registerCommand('exportSVG', async (options: ExportSvgOptions & { pageId?: string } = {}): Promise<string> => {
        if (!renderer?.exportSVG) throw new Error('Current renderer does not support exportSVG');
        const { pageId, ...rest } = options;
        return renderer.exportSVG(deepClone(findPage(store.getState().document, pageId)), rest);
      });
      ctx.registerCommand(
        'inspectExport',
        (
          options: ExportImageOptions & { pageId?: string; minImageDpi?: number } = {}
        ): ExportInspection => {
          const { pageId, ...rest } = options;
          const page = findPage(store.getState().document, pageId);
          return inspectPageExport(page, {
            ...rest,
            getImageSize: renderer?.getImageNaturalSize ? src => renderer.getImageNaturalSize!(src) : undefined,
          });
        }
      );
    },
  };

  const allPlugins: EditorPlugin[] = [
    coreCommandsPlugin,
    ...resolveDefaultPlugins(options.defaultPlugins),
    ...(options.plugins ?? []),
  ];

  pluginManager.installAll(
    allPlugins,
    (registerCommand, trackCleanup) => ({
      rendererName: renderer?.name ?? null,
      getState: store.getState,
      subscribe: ((...args: any[]) => {
        const off = (store.subscribe as any)(...args);
        trackCleanup(off);
        return off;
      }) as any,
      registerCommand,
      executeCommand(name: string, ...args: any[]) {
        const fn = pluginManager.getCommand(name);
        return fn ? fn(...args) : undefined;
      },
      on(type, listener) {
        const off = emitter.on(type, listener);
        trackCleanup(off);
        return off;
      },
      transaction,
      registerNormalizer(normalize) {
        normalizers.add(normalize);
        const off = () => normalizers.delete(normalize);
        trackCleanup(off);
        return off;
      },
      select,
      setActivePage,
      setViewport,
      setOverlay,
      applyHistoryDocument(source, canUndo, canRedo) {
        const document = copyDocument(source);
        renderer?.registerFonts?.(document.fonts);
        // 历史快照保存后字体可能才加载完成
        layoutDocument(document);
        const activeId = store.getState().session.activePageId;
        const page = document.pages.find(p => p.id === activeId);
        const changes: DocumentChange[] = page
          ? [{ type: 'page:replace', pageId: page.id, page: deepClone(page) }]
          : [];
        commitDocument(document, changes, 'history', { history: { canUndo, canRedo } });
      },
      setHistoryStatus(canUndo, canRedo) {
        store.setState(prev => {
          if (prev.history.canUndo === canUndo && prev.history.canRedo === canRedo) return prev;
          return { ...prev, history: { canUndo, canRedo } };
        });
      },
      getRenderer: () => renderer,
    }),
    renderer?.name ?? null
  );

  // 初始文档在插件安装之前就已存在，补做一次修正
  const normalizedDoc = deepClone(initialDoc);
  if (normalizeDocument(normalizedDoc).length > 0) store.setState(prev => ({ ...prev, document: normalizedDoc }));
  renderer?.registerFonts?.(normalizedDoc.fonts);

  const loadDocument = (input: unknown) => {
    const { document, activePageId } = importDocument(input);
    normalizeDocument(document);
    renderer?.registerFonts?.(document.fonts);
    layoutDocument(document);
    const prevSnapshot = store.getState();
    const nextRevision = prevSnapshot.revision + 1;
    store.setState(prev => ({
      ...prev,
      document,
      session: { ...prev.session, activePageId, selectionIds: [] },
      preview: { active: false, transforms: [] },
      revision: nextRevision,
    }));
    const page = document.pages.find(p => p.id === activePageId) ?? document.pages[0];
    if (page) {
      renderer?.setSelection([]);
      renderer?.render(deepClone(page));
    }
    emitter.emit('document:changed', {
      revision: nextRevision,
      source: 'load',
      changes: page ? [{ type: 'page:replace', pageId: page.id, page: deepClone(page) }] : [],
      previousDocument: prevSnapshot.document,
      document,
    });
  };

  const mount = (container: HTMLElement) => {
    if (!renderer) {
      return () => {};
    }
    void renderer.mount(container);
    offRendererInput?.();
    const detach = renderer.onInput(handleRendererInput);
    offRendererInput = detach;
    syncTextLayout();
    const state = store.getState();
    const page = state.document.pages.find(p => p.id === state.session.activePageId) ?? state.document.pages[0];
    if (page) {
      renderer.render(deepClone(page));
    }
    // 恢复挂载前（或上次挂载）的选区与视口
    const { selectionIds, viewport } = state.session;
    if (selectionIds.length > 0) renderer.setSelection(selectionIds);
    if (viewport.zoom !== 1 || viewport.x !== 0 || viewport.y !== 0) renderer.setViewport(viewport);
    return () => {
      if (offRendererInput !== detach) return;
      detach();
      offRendererInput = null;
      renderer.unmount?.();
      if (store.getState().session.overlay?.textEditing) setOverlay({ textEditing: null });
      if (store.getState().preview.active) {
        store.setState(prev => ({ ...prev, preview: { active: false, transforms: [] } }));
      }
    };
  };

  const destroy = async () => {
    if (destroyed) return;
    destroyed = true;
    offRendererInput?.();
    offRendererInput = null;
    pluginManager.destroy();
    store.clear();
    emitter.clear();
    await renderer?.destroy();
  };

  return {
    commands: pluginManager.getCommandsProxy() as unknown as EditorCommands,
    getState: store.getState,
    subscribe: store.subscribe.bind(store) as HeadlessEditor['subscribe'],
    on: emitter.on.bind(emitter),
    transaction,
    select,
    setActivePage,
    setViewport,
    loadDocument,
    toJSON: () => deepClone(store.getState().document),
    mount,
    getInstalledPlugins: () => pluginManager.getInstalledNames(),
    destroy,
  };
}
