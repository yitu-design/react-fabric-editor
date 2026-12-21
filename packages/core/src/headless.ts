/**
 * @ydesign/core/headless
 *
 * 无 Fabric 依赖的编辑器内核入口。
 * 提供：纯文档读写、实例级 Store/Selector 订阅、原子事务、命令系统、插件运行时与 Renderer 注入接口。
 */

import { deepClone } from './document/document';
import { TypedEventEmitter } from './events/typed-emitter';
import { exportLegacyDocument, importDocument } from './models/legacy-converter';
import {
  createEmptyDocument,
  createRectElement,
  normalizeAngle,
  type DesignElement,
  type DesignPage,
  type EditorDocument,
  type Paint,
} from './models/schema';
import { PluginManager } from './plugin/manager';
import type { CommandHandler, CoreEvents, EditorPlugin, TransactionDraft } from './plugin/types';
import { createEditingPlugin } from './plugins/editing';
import { createFabricEffectsPlugin } from './plugins/fabric-effects';
import { createGuidesPlugin } from './plugins/guides';
import { createHistoryPlugin, type HistoryPluginOptions } from './plugins/history';
import { createHotkeysPlugin } from './plugins/hotkeys';
import { computeRotationPatches, selectSelectionAngle } from './plugins/transform';
import type { ChangeSet, DocumentChange, Renderer, RendererInput, Viewport } from './renderer/types';
import {
  EditorStore,
  type EditorSnapshot,
  type EqualityFn,
  type OverlayState,
  type Selector,
  type StoreListener,
} from './store/editor-store';

export * from './models/schema';
export * from './models/legacy-converter';
export * from './renderer/types';
export * from './store/editor-store';
export * from './plugin/types';
export { createHistoryPlugin, type HistoryPluginOptions } from './plugins/history';
export { createEditingPlugin, type AlignMode } from './plugins/editing';
export { createFabricEffectsPlugin } from './plugins/fabric-effects';
export { createGuidesPlugin } from './plugins/guides';
export { createHotkeysPlugin } from './plugins/hotkeys';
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
  guides?: boolean;
  hotkeys?: boolean;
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
  readonly commands: Record<string, CommandHandler>;
  getState(): EditorSnapshot;
  subscribe(listener: StoreListener): () => void;
  subscribe<T>(
    selector: Selector<T>,
    listener: (value: T, prevValue: T) => void,
    equalityFn?: EqualityFn<T>
  ): () => void;
  on<Key extends keyof CoreEvents>(type: Key, listener: (payload: CoreEvents[Key]) => void): () => void;
  transaction(fn: (tx: TransactionDraft) => void): void;
  select(ids: readonly string[]): void;
  setActivePage(pageId: string): void;
  setViewport(viewport: Viewport): void;
  loadDocument(input: unknown): void;
  toJSON(): EditorDocument;
  toLegacyJSON(): ReturnType<typeof exportLegacyDocument>;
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
  if (opts.guides !== false) {
    list.push(createGuidesPlugin());
  }
  if (opts.hotkeys !== false) {
    list.push(createHotkeysPlugin());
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

  const findPage = (doc: EditorDocument, pageId?: string): DesignPage => {
    const id = pageId ?? store.getState().session.activePageId;
    const page = doc.pages.find(p => p.id === id);
    if (!page) {
      throw new Error(`Page "${id}" not found`);
    }
    return page;
  };

  const commitDocument = (
    nextDoc: EditorDocument,
    changes: DocumentChange[],
    source: ChangeSet['source'],
    extraHistory?: { canUndo: boolean; canRedo: boolean }
  ) => {
    const prevSnapshot = store.getState();
    const nextRevision = prevSnapshot.revision + 1;
    store.setState(prev => ({
      ...prev,
      document: nextDoc,
      history: extraHistory ?? prev.history,
      revision: nextRevision,
    }));

    const changeSet: ChangeSet = { revision: nextRevision, source, changes };
    renderer?.applyChanges(changeSet);

    emitter.emit('document:changed', {
      revision: nextRevision,
      source,
      changes,
      previousDocument: prevSnapshot.document,
      document: nextDoc,
    });
  };

  const transaction = (fn: (tx: TransactionDraft) => void) => {
    const prevDoc = store.getState().document;
    const workingDoc = deepClone(prevDoc);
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
        page.children[idx] = { ...page.children[idx], ...deepClone(normalizedPatch) } as DesignElement;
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
    };

    // 若 fn 抛错，workingDoc 直接丢弃，保证原子回滚
    fn(draft);

    if (changes.length === 0) return;
    commitDocument(workingDoc, changes, 'command');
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
    renderer?.render(deepClone(target));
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
    if (input.type === 'viewport:change') {
      setViewport(input.viewport);
    }
  };

  // 内置基础核心命令插件（可被其他插件依赖）
  const coreCommandsPlugin: EditorPlugin = {
    name: 'core-commands',
    setup(ctx) {
      ctx.registerCommand('addRect', (props: Partial<DesignElement> & { id: string }) => {
        transaction(tx => {
          tx.addElement(createRectElement(props as any));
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
      ctx.registerCommand('moveSelection', (dx: number, dy: number) => {
        const state = store.getState();
        const page = state.document.pages.find(p => p.id === state.session.activePageId);
        if (!page) return;
        const unlocked = state.session.selectionIds
          .map(id => page.children.find(el => el.id === id))
          .filter((el): el is DesignElement => Boolean(el && !el.locked));
        if (unlocked.length === 0) return;

        transaction(tx => {
          for (const el of unlocked) {
            tx.updateElement(el.id, { x: el.x + dx, y: el.y + dy });
          }
        });
      });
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
      select,
      setActivePage,
      setViewport,
      setOverlay,
      applyHistoryDocument(document, canUndo, canRedo) {
        const activeId = store.getState().session.activePageId;
        const page = document.pages.find(p => p.id === activeId) ?? document.pages[0];
        const nextActiveId = page?.id ?? '';
        if (nextActiveId !== activeId) {
          store.setState(prev => ({
            ...prev,
            session: { ...prev.session, activePageId: nextActiveId, selectionIds: [], selectionAngle: 0 },
          }));
        }
        const changes: DocumentChange[] = page
          ? [{ type: 'page:replace', pageId: page.id, page: deepClone(page) }]
          : [];
        commitDocument(deepClone(document), changes, 'history', { canUndo, canRedo });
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

  const loadDocument = (input: unknown) => {
    const { document, activePageId } = importDocument(input);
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
    offRendererInput = renderer.onInput(handleRendererInput);
    const state = store.getState();
    const page = state.document.pages.find(p => p.id === state.session.activePageId) ?? state.document.pages[0];
    if (page) {
      renderer.render(deepClone(page));
    }
    return () => {
      offRendererInput?.();
      offRendererInput = null;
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
    commands: pluginManager.getCommandsProxy(),
    getState: store.getState,
    subscribe: store.subscribe.bind(store) as HeadlessEditor['subscribe'],
    on: emitter.on.bind(emitter),
    transaction,
    select,
    setActivePage,
    setViewport,
    loadDocument,
    toJSON: () => deepClone(store.getState().document),
    toLegacyJSON: () => exportLegacyDocument(store.getState().document, store.getState().session.activePageId),
    mount,
    getInstalledPlugins: () => pluginManager.getInstalledNames(),
    destroy,
  };
}
