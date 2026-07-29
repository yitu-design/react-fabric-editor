import type { FabricObject, ITemplate } from '@ydesign/core';

import { Editor } from '@ydesign/core';

import { types, Instance, cast, flow, destroy, getSnapshot, onSnapshot } from 'mobx-state-tree';
import { downloadFile } from './utils/download';
import JSZip from 'jszip';
import * as fonts from './utils/fonts';
import { observable, toJS, reaction } from 'mobx';
import { isEqual } from 'es-toolkit/compat';
import { getJSONFontFamily } from './utils/index';
import {
  createPageId,
  deepClone,
  fontsFromParsedInput,
  normalizePageSnapshot,
  pageRecordForExport,
  pageRecordFromSnapshot,
  pageSnapshotFromTemplate,
  pagesFromParsedInput,
  parseDocumentInput,
  resolvePageThumbnail,
  resolveTemplateThumbnail,
  singleTemplateFromParsedInput,
  templateFromPageRecord,
  isLegacyYdesignDocument,
  type DesignDocument,
  type LegacyYdesignDocument,
  type LoadJSONOptions,
  type PageSnapshot,
  type ParsedDocumentInput,
} from './document';
import {
  createDocumentHistoryEntry,
  pushUnifiedHistory,
  stripCanvasHistoryMarkersForPage,
  type DocumentHistoryEntry,
  type DocumentHistoryType,
  type PageCanvasHistoryCache,
  type UnifiedHistoryItem,
} from './document-history';

export type { DesignDocument, PageSnapshot, LegacyYdesignDocument as YdesignDocument, LoadJSONMode, LoadJSONOptions } from './document';
export type { DocumentHistoryEntry, DocumentHistoryType, UnifiedHistoryItem } from './document-history';
export { isLegacyYdesignDocument as isYdesignDocument };
export {
  deepClone,
  createPageId,
  pageRecordFromSnapshot,
  pageRecordForExport,
  parseDocumentInput,
  resolvePageThumbnail,
  resolveTemplateThumbnail,
  templateFromPageRecord,
  pageSnapshotFromTemplate,
  pagesFromParsedInput,
  singleTemplateFromParsedInput,
  fontsFromParsedInput,
};

export interface ExportOptions {
  multiplier: number;
  format?: 'jpeg' | 'png' | 'webp';
  quality?: number;
  enableRetinaScaling?: boolean;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  filter?: (object: any) => boolean;
}

/**
 * 通知回调（解耦自 antd / element-plus 等具体 UI 库）
 *
 * 默认实现仅 console.log，宿主应用（react-editor / vue-editor）应在初始化时
 * 调用 setNotify() 注入自己的 toast / message API。
 */
export type NotifyLevel = 'info' | 'success' | 'warn' | 'error';
export type NotifyFn = (level: NotifyLevel, msg: string) => void;

let _notify: NotifyFn = (level, msg) => {
  const prefix = '[ydesign]';
  if (level === 'error' || level === 'warn') {
    console.warn(prefix, msg);
  } else {
    console.log(prefix, msg);
  }
};

export const setNotify = (fn: NotifyFn) => {
  _notify = fn;
};

export const getNotify = (): NotifyFn => _notify;

export const forEveryChild = (node: any, cb: any) => {
  if (node?.objects) {
    for (const r of node.objects) {
      if (!0 === cb(r)) {
        break;
      }
      forEveryChild(r, cb);
    }
  }
};

export const Font = types
  .model('Font', {
    fontFamily: types.string,
    name: types.optional(types.string, ''),
    url: types.optional(types.string, ''),
    img: types.optional(types.string, ''),
    styles: types.frozen(),
  })
  .preProcessSnapshot(e => Object.assign(Object.assign({}, e), { fontFamily: e.fontFamily || e.name }));

/**
 * 多页中的一页（MST）。
 * - data：该页完整 ITemplate（持久化真相，切页时热加载）
 * - thumbnail / name：仅 UI，导出 DesignDocument 时会去掉
 */
export const Page = types
  .model('Page', {
    id: types.identifier,
    name: types.optional(types.string, 'Page'),
    width: types.number,
    height: types.number,
    thumbnail: types.optional(types.string, ''),
    data: types.maybeNull(types.frozen<ITemplate>()),
  })
  .preProcessSnapshot(snapshot => normalizePageSnapshot(snapshot as PageSnapshot));

/** @deprecated 使用 Page */
export const Scene = Page;

/**
 * 编辑器 Store（MST）
 *
 * ## 多页相关数据怎么分
 * | 字段 | 含义 |
 * |------|------|
 * | `pages[].data` | 每一页的完整 JSON（真相）；非当前页只存在这里 |
 * | `activePageId` | 当前画布对应哪一页 |
 * | `objects` | **当前页**画布上元素的 JSON 镜像（由图层面板 / change 订阅用）；随画布实时更新，**不是**多页归档 |
 * | `width` / `height` / `backgroundColor` | **当前页** workarea 的 UI 镜像 |
 *
 * ## 选区相关
 * 1. `selectedElementsIds` — 选中元素 id
 * 2. `selectedElements` — 按 id 从 canvas 取 Fabric 实例（依赖 `_updateTrigger`）
 * 3. `selectElements(ids)` — 只写 MST ids；真正画布选区需 objectsHandler
 * 4. `selectedShapes` — 展开 group 后的叶子节点
 *
 * 详见 docs/architecture/multi-page-scenes.md
 */
export const Store = types
  .model('Store', {
    // —— 工程 / 会话 ——
    /** 设计稿显示名（demo Topbar 可改） */
    name: 'yitu-design',
    /** 业务鉴权 token（远程保存等）；空则跳过上传 */
    token: '',
    /** 创建 store 时传入的 license / 标识 key */
    _key: '',

    // —— 当前页画布尺寸与显示（镜像 active page 的 workarea） ——
    /** 当前页宽（px） */
    width: 1080,
    /** 当前页高（px） */
    height: 1080,
    /** 当前视口缩放比（UI 数字；真实缩放走 zoomHandler） */
    scale: 1,
    /** 「适合屏幕」时的缩放比 */
    scaleToFit: 1,
    /** 显示单位：px / mm / cm / in 等 */
    unit: 'px',
    /** 与 unit 换算相关的 DPI */
    dpi: 72,
    /** 出血（业务扩展用，引擎侧可选） */
    bleed: 0,
    /** 是否显示出血线 */
    bleedVisible: false,
    /** 是否显示标尺（与 RulerHandler / 业务开关配合） */
    rulesVisible: false,

    // —— 当前页内容镜像 ——
    /**
     * 当前画布（= active page）上对象的 JSON 列表。
     * 由 ObjectsHandler.updateContextObjects → setObjects 写入；存的是 toJSON 快照，不是 Fabric 实例。
     * 用途：图层面板、字体列表扫描、store.on('change') 自动保存。
     * 多页归档请看 pages[].data，不要把 objects 当成全文档。
     */
    objects: types.array(types.frozen()),
    /** 当前页背景（字符串色或渐变对象） */
    backgroundColor: types.optional(types.union(types.string, types.frozen<Record<string, any>>()), '#fff'),

    // —— 选区 / UI 壳 ——
    /** 当前选中元素 id（MST）；与 canvas ActiveSelection 需配合 objectsHandler */
    selectedElementsIds: types.array(types.string),
    /** 当前打开的侧栏 Section 名 */
    openedSidePanel: '',

    // —— 字体 ——
    /** 本设计用到的自定义 / 已登记字体 */
    fonts: types.array(Font),

    // —— 引擎挂载 ——
    /** Fabric Editor 实例；Workspace 挂载后才有值 */
    editor: types.frozen<Editor | null>(null),
    /** 业务自定义扩展字段（原样进出 toDocumentJSON） */
    custom: types.frozen(),

    // —— 导出能力 ——
    /**
     * 当前画布尺寸是否超过「建议客户端导出」阈值（由 workarea:size-warning 驱动）。
     * UI 层可据此决定是否展示服务端（云渲染）引导。
     */
    isOverExportThreshold: false,

    // —— 内部刷新触发器 ——
    /** 递增以强制 observer 重读 selectedElements 等 */
    _updateTrigger: 0,
    /** 文字字号变更时递增，驱动工具栏刷新 */
    _updateFontSize: 0,
    /** 后台补齐缺失缩略图时为 true，业务层可据此跳过自动保存 */
    _hydratingThumbnails: false,
    /** 切页事务进行中：objects 会被整页替换，不应触发自动保存 */
    _switchingPage: false,

    // —— 多页 ——
    /** 全部页；非当前页的完整内容只在 pages[i].data */
    pages: types.array(Page),
    /** 当前画布绑定的页 id；切换用 setActivePage */
    activePageId: types.optional(types.string, ''),
  })
  .views(self => ({
    /** @deprecated 使用 pages */
    get scenes() {
      return self.pages;
    },
    /** @deprecated 使用 activePageId */
    get activeSceneId() {
      return self.activePageId;
    },
    /**
     * 当前选中元素的 Fabric 实例数组（按 selectedElementsIds 查找）。
     * 依赖 _updateTrigger，对象修改后需 _triggerUpdate。
     */
    get selectedElements(): FabricObject[] {
      const _trigger = self._updateTrigger;
      console.log('_trigger都变化是触发聚焦元素的刷新 ---> ', _trigger);
      return self.selectedElementsIds.map(id => self.editor?.objectsHandler.findOneById(id));
    },
    /** 当前活动页 MST 节点 */
    get activePage() {
      return self.pages.find(page => page.id === self.activePageId) ?? null;
    },
    /** @deprecated 使用 activePage */
    get activeScene() {
      return self.pages.find(page => page.id === self.activePageId) ?? null;
    },
  }))
  .volatile(() => ({
    /**
     * 统一时间线撤销/重做栈（按操作发生顺序）。
     * document = 页结构快照；canvas = 页内编辑标记（pageId + 真实栈在 Handler / 按页缓存）。
     */
    _historyUndos: [] as UnifiedHistoryItem[],
    _historyRedos: [] as UnifiedHistoryItem[],
    /** 离开某页时缓存的 HistoryHandler 栈，切回或文档恢复后还原 */
    _pageHistoryCache: {} as Record<string, PageCanvasHistoryCache>,
    /** 正在应用历史（文档恢复 / 统一 undo），避免事件回调重复压栈 */
    _applyingDocumentHistory: false,
    /** 画布 HistoryHandler.undos.length 镜像，用于检测新增了几条页内记录 */
    _lastCanvasUndoCount: 0,
    /** 画布栈状态镜像（调试 / 兼容）；统一 hasUndo 以时间线为准 */
    _canvasHasUndo: false,
    _canvasHasRedo: false,
  }))
  .views(self => ({
    /** 统一撤销：按时间线，后发生的先撤 */
    get hasUndo() {
      return self._historyUndos.length > 0;
    },
    /** 统一重做 */
    get hasRedo() {
      return self._historyRedos.length > 0;
    },
  }))
  .views(self => ({
    /** 选区内展开 group 后的叶子形状（排除 group 自身） */
    get selectedShapes() {
      const t: FabricObject[] = [];
      forEveryChild({ objects: self.selectedElements }, (e: FabricObject) => {
        'group' !== e?.type && t.push(e);
      });
      return t;
    },
    /** 在当前画布对象树中按回调查找第一个匹配元素 */
    find(callback: (e: any) => boolean) {
      let i: any;
      const objects = self.editor?.customCanvas.canvas.getObjects();
      if (objects) {
        forEveryChild({ objects }, (e: FabricObject) => {
          if (!i && callback(e)) {
            i = e;
            return !0;
          }
        });
        return i;
      }
    },
    /** 按 id 取当前画布上的 Fabric 对象 */
    getElementById(id: string) {
      return self.editor?.objectsHandler.findOneById(id);
    },
  }))
  // —— 内部同步（一般仅由 Workspace / Handler 调用） ——
  .actions(self => ({
    /** Workspace 创建 Editor 后挂到 store */
    _setEditor(editor: Editor) {
      self.editor = editor;
    },
    /** 强制刷新依赖 selectedElements 的 UI */
    _triggerUpdate() {
      self._updateTrigger = self._updateTrigger + 1;
    },
    /** 强制刷新字号相关 UI */
    _fontSizeUpdate() {
      self._updateFontSize = self._updateFontSize + 1;
    },
    /** 撤销/重做时只同步背景色到 store，不写回画布 */
    _syncBackgroundColor(color: any) {
      self.backgroundColor = color;
    },
    /** workarea:changed 时同步当前页宽高到 store */
    _workareaSizeChanged(width: number, height: number) {
      self.width = width || self.width;
      self.height = height || self.height;
    },
    /** 同步导出阈值状态 */
    _setOverExportThreshold(val: boolean) {
      self.isOverExportThreshold = val;
    },
    /** 镜像画布 HistoryHandler，并把新增的页内记录压入统一时间线 */
    _syncCanvasHistoryStatus(status: { hasUndo?: boolean; hasRedo?: boolean }) {
      if (typeof status.hasUndo === 'boolean') {
        self._canvasHasUndo = status.hasUndo;
      }
      if (typeof status.hasRedo === 'boolean') {
        self._canvasHasRedo = status.hasRedo;
      }

      const undoCount = self.editor?.historyHandler.getStatus().undos.length ?? 0;

      // 切页 / 恢复文档 / hydrate：只对齐计数，不剥其它页的 canvas 标记
      if (self._applyingDocumentHistory || self._switchingPage || self._hydratingThumbnails) {
        self._lastCanvasUndoCount = undoCount;
        return;
      }

      if (undoCount > self._lastCanvasUndoCount) {
        const added = undoCount - self._lastCanvasUndoCount;
        const pageId = self.activePageId;
        let undos = self._historyUndos;
        let redos: UnifiedHistoryItem[] = [];
        for (let i = 0; i < added; i++) {
          const next = pushUnifiedHistory(undos, redos, { kind: 'canvas', pageId });
          undos = next.undos;
          redos = next.redos;
        }
        self._historyUndos = undos;
        self._historyRedos = redos;
      } else if (undoCount === 0 && self._lastCanvasUndoCount !== 0 && self.activePageId) {
        // 当前页画布栈被意外清空（非切页）：只剥该页标记
        self._historyUndos = stripCanvasHistoryMarkersForPage(self._historyUndos, self.activePageId);
        self._historyRedos = stripCanvasHistoryMarkersForPage(self._historyRedos, self.activePageId);
        delete self._pageHistoryCache[self.activePageId];
      }

      self._lastCanvasUndoCount = undoCount;
    },
    /** 离开某页前：把 HistoryHandler 栈深拷贝进按页缓存 */
    _savePageHistoryCache(pageId: string) {
      if (!pageId || !self.editor) return;
      const stacks = self.editor.historyHandler.exportStacks();
      self._pageHistoryCache = {
        ...self._pageHistoryCache,
        [pageId]: deepClone({
          undos: stacks.undos,
          redos: stacks.redos,
          current: stacks.current,
          currentBgColor: stacks.currentBgColor,
        }),
      };
    },
    /** 进入某页且 history.init 之后：还原该页缓存的画布栈（若有） */
    _restorePageHistoryCache(pageId: string) {
      if (!pageId || !self.editor) return;
      const cached = self._pageHistoryCache[pageId];
      if (!cached) {
        self._lastCanvasUndoCount = self.editor.historyHandler.getStatus().undos.length ?? 0;
        return;
      }
      self.editor.historyHandler.importStacks({
        undos: deepClone(cached.undos),
        redos: deepClone(cached.redos),
        current: deepClone(cached.current),
        currentBgColor: deepClone(cached.currentBgColor),
      });
      self._lastCanvasUndoCount = cached.undos.length;
      self._canvasHasUndo = cached.undos.length >= 1;
      self._canvasHasRedo = cached.redos.length > 0;
    },
  }))
  // —— 当前页编辑便捷 API ——
  .actions(self => ({
    /** 设置当前页背景（store + workarea） */
    setBackgroundColor(color: string | Record<string, any>, isHistory?: boolean) {
      self.backgroundColor = color;
      self.editor?.workareaHandler.setWorkareaBgColor(color, isHistory);
    },
    /** 更新元素属性；未传 element 则改当前选中 */
    set(options: any, element?: FabricObject) {
      self.editor?.objectsHandler.update(options, element?.id);
    },
    /** 设置显示单位与 DPI */
    setUnit({ unit, dpi }: { unit: any; dpi?: any }) {
      self.unit = unit || self.unit;
      self.dpi = dpi || self.dpi;
    },
    /**
     * 写入当前页 objects 镜像（通常由 core ObjectsHandler.updateContextObjects 调用）。
     * 切页后会随新页 canvas 内容被整体替换。
     */
    setObjects(objects: any) {
      self.objects = objects;
    },
    /** 只更新 MST 选中 ids；画布选区请另调 objectsHandler.select */
    selectElements(ids: string[]) {
      self.selectedElementsIds = cast(ids);
    },
    /** 打开侧栏某一 Section */
    openSidePanel(t: string) {
      if (self.openedSidePanel !== t) {
        self.openedSidePanel = t;
      }
    },
    /** 按 id 删除当前页上的元素 */
    deleteElements(ids: string[]) {
      ids.forEach(id => {
        self.editor?.objectsHandler.remove(id);
      });
    },
    /** 写入 UI 缩放数字（真实视口请用 zoomHandler） */
    setScale(scale: number) {
      self.scale = scale;
    },
    /** 复制当前选中元素 */
    clone() {
      self.editor?.objectsHandler.clone();
    },
    /**
     * 向当前页画布添加元素（JSON → Fabric）
     * @param isHistory 是否进历史
     * @param autoSelect 添加后是否选中，默认 true
     */
    addElement(options: any, isHistory?: boolean, autoSelect?: boolean) {
      console.log('添加json数据', options);
      return self.editor?.objectsHandler.addJson(options, isHistory, autoSelect);
    },
    /** 设置当前页 workarea 尺寸（px） */
    setSize({ width, height }: { width: number; height: number; useMagic?: boolean }) {
      self.editor?.workareaHandler.setSize({ width, height });
    },
    /** 订阅 editor 事件，把画布变更同步到 store UI 状态 */
    setupEditorListeners() {
      if (!self.editor) return;
      self.editor.on('object:modified', () => {
        self._triggerUpdate();
      });
      self.editor.on('textbox:modified', () => {
        self._fontSizeUpdate();
      });
      self.editor.on('history:changed', (data: any) => {
        if (data?.backgroundColor !== undefined) {
          self._syncBackgroundColor(data.backgroundColor);
        }
        // 必须走 action：事件回调不在 MST action 上下文里
        self._syncCanvasHistoryStatus({
          hasUndo: data?.hasUndo,
          hasRedo: data?.hasRedo,
        });
      });
      self.editor.on('workarea:changed', ({ target }: { target: { width: number; height: number } }) => {
        self._workareaSizeChanged(target.width, target.height);
        // 每次尺寸变化时同步导出阈值状态（覆盖所有路径：拖拽/setSize/历史回退）
        const { width: warnW, height: warnH } = self.editor!.resizeHandler.exportWarnSize;
        self._setOverExportThreshold(target.width > warnW || target.height > warnH);
      });
      // workarea:max-size 仅在拖拽到硬上限时触发，保留以便业务方外部监听，store 侧不额外处理
      self.editor.on('workarea:max-size', (target: { maxWidth: number; maxHeight: number }) => {
        _notify('warn', `画布已达到最大尺寸限制：${target.maxWidth} × ${target.maxHeight} px`);
      });
      // 快捷键走统一 undo/redo（按时间线倒序）
      self.editor.hotkeyHandler.register({
        hotkey: 'ctrl+z, command+z',
        handler: event => {
          event.preventDefault();
          (self as any).undo();
        },
        description: '撤销',
      });
      self.editor.hotkeyHandler.register({
        hotkey: 'ctrl+shift+z, command+shift+z',
        handler: event => {
          event.preventDefault();
          (self as any).redo();
        },
        description: '重做',
      });
    },
  }))
  // —— 图层：内部遍历 ——
  .actions(self => ({
    /** 对可上移的选中层执行 callback（内部） */
    _forEachElementUp(ids: Array<string>, callback: Function) {
      if (!self.editor) return;
      const children = self.editor.layerHandler.getEffectiveLayers();
      const objects = ids.map(t => ({ id: t, index: children.findIndex(e => e.id === t) }));
      objects.sort((e, t) => t.index - e.index);
      for (const { index: o } of objects) {
        if (-1 == o) {
          continue;
        }
        const i = o < children.length - 1 && children[o + 1];
        // @ts-ignore
        const r = ids.indexOf(i?.id) >= 0;
        o === children.length - 1 || r || callback(o);
      }
    },
    /** 对可下移的选中层执行 callback（内部） */
    _forEachElementDown(ids: Array<string>, callback: Function) {
      if (!self.editor) return;
      const children = self.editor.layerHandler.getEffectiveLayers();
      const objects = ids.map(t => ({ id: t, index: children.findIndex(e => e.id === t) }));
      objects.sort((e, t) => t.index - e.index);
      for (const { index: o } of objects) {
        if (-1 == o) {
          continue;
        }
        const i = o > 0 && children[o - 1];
        // @ts-ignore
        const r = ids.indexOf(i?.id) >= 0;
        o === 0 || r || callback(o);
      }
      return !1;
    },
  }))
  // —— 图层：当前页 z-order ——
  .actions(self => ({
    /** 选中元素是否还能再上移一层 */
    canMoveElementsUp(ids: Array<string>) {
      let canMove = false;
      self._forEachElementUp(ids, () => {
        canMove = true;
      });
      return canMove;
    },
    /** 上移一层（多选按索引从高到低） */
    moveElementsUp(ids: Array<string>) {
      if (!self.editor) return;

      const children = self.editor.layerHandler.getEffectiveLayers();

      const sortedIds = [...ids]
        .map(id => ({
          id,
          index: children.findIndex(e => e.id === id),
        }))
        .filter(item => item.index !== -1)
        .sort((a, b) => b.index - a.index)
        .map(item => item.id);

      sortedIds.forEach(id => {
        self.editor?.layerHandler.bringForward(id);
      });

      self._triggerUpdate();
    },
    /** 是否还能置顶（与 canMoveElementsUp 同义） */
    canMoveElementsTop(ids: Array<string>) {
      return this.canMoveElementsUp(ids);
    },
    /** 置顶 */
    moveElementsTop(ids: Array<string>) {
      if (!self.editor) return;
      ids.forEach(id => {
        self.editor?.layerHandler.bringToFront(id);
      });
      self._triggerUpdate();
    },
    /** 选中元素是否还能再下移一层 */
    canMoveElementsDown(ids: Array<string>) {
      let canMove = false;
      self._forEachElementDown(ids, () => {
        canMove = true;
      });
      return canMove;
    },
    /** 下移一层 */
    moveElementsDown(ids: Array<string>) {
      if (!self.editor) return;
      const children = self.editor.layerHandler.getEffectiveLayers();

      const sortedIds = [...ids]
        .map(id => ({ id, index: children.findIndex(e => e.id === id) }))
        .filter(item => item.index !== -1)
        .sort((a, b) => a.index - b.index)
        .map(item => item.id);

      sortedIds.forEach(id => {
        self.editor?.layerHandler.sendBackwards(id);
      });
      self._triggerUpdate();
    },
    /** 是否还能置底（与 canMoveElementsDown 同义） */
    canMoveElementsBottom(ids: Array<string>) {
      return this.canMoveElementsDown(ids);
    },
    /** 置底 */
    moveElementsBottom(ids: Array<string>) {
      if (!self.editor) return;
      ids.forEach(id => {
        self.editor?.layerHandler.sendToBack(id);
      });
      self._triggerUpdate();
    },
    /** @deprecated 未实现；请用 layerHandler */
    setElementZIndex() {},
  }))
  // —— 多页：内存真相在 pages[].data；画布只渲染 activePageId ——
  .actions(self => ({
    /**
     * 把当前 canvas 写入 pages[activePageId].data（内容真相）。
     * 与 refreshPageThumbnail（UI 缓存）是两条独立管线，见 multi-page-scenes.md §J。
     * 切页 / 导出 / ensurePagesInitialized 前必须调用。
     */
    _commitActivePage() {
      if (!self.editor || !self.activePageId) return;
      const page = self.pages.find(item => item.id === self.activePageId);
      if (!page) return;
      // 裁剪中途序列化会写入 CropImage 且丢失原图，切页前必须先取消
      if (self.editor.imageCropHandler.isCroping()) {
        self.editor.imageCropHandler.cropCancel();
      }
      const data = self.editor.sceneHandler.exportToJSON();
      page.data = data;
      const workarea = (data.objects as any[] | undefined)?.find(obj => obj.id === 'workarea');
      if (workarea) {
        page.width = workarea.width;
        page.height = workarea.height;
      } else {
        page.width = self.width;
        page.height = self.height;
      }
    },
    /**
     * 刷新缩略图（仅允许刷新当前活动页：缩略图来自当前 canvas 导出）。
     * UI 侧会防抖调用；切页前后也会各刷一次。
     * 切页 / hydrate 进行中默认跳过，避免 canvas 与 activePageId 不一致时把空白图写进离开页。
     */
    refreshPageThumbnail: flow(function* (pageId?: string, options?: { force?: boolean }) {
      if (!options?.force && (self._switchingPage || self._hydratingThumbnails)) {
        return;
      }
      const id = pageId ?? self.activePageId;
      if (!self.editor || !id || id !== self.activePageId) return;
      const page = self.pages.find(item => item.id === id);
      if (!page) return;
      const thumbnail = yield self.editor.sceneHandler.toThumbnail({ multiplier: 0.2 });
      if (thumbnail) {
        page.thumbnail = thumbnail;
      }
    }),
    /**
     * 为缺失 thumbnail 的页补齐缩略图（不改变 activePageId）。
     * 逐页 switchScene → toThumbnail → 最后恢复当前活动页画布。
     * 已有 thumbnail（含 API 远程 URL）的页会跳过。
     */
    hydrateMissingThumbnails: flow(function* () {
      if (!self.editor || self.pages.length === 0) return;

      const originalId = self.activePageId;
      const originalPage = self.pages.find(item => item.id === originalId);
      if (!originalPage?.data) return;

      const missing = self.pages.filter(page => !page.thumbnail && page.data);
      if (missing.length === 0) return;

      self._hydratingThumbnails = true;
      try {
        for (const page of missing) {
          if (page.thumbnail || !page.data) continue;
          self.selectElements([]);
          yield self.editor.sceneHandler.switchScene(deepClone(page.data), { toId: page.id });
          const thumbnail = yield self.editor.sceneHandler.toThumbnail({ multiplier: 0.2 });
          if (thumbnail) {
            page.thumbnail = thumbnail;
          }
        }

        self.selectElements([]);
        const workarea = yield self.editor.sceneHandler.switchScene(deepClone(originalPage.data), {
          fromId: originalId,
          toId: originalId,
        });
        if (workarea) {
          self.width = workarea.width;
          self.height = workarea.height;
          self.backgroundColor = workarea.fill;
        }
      } finally {
        self._hydratingThumbnails = false;
      }
    }),
    /** 根据 template objects 更新 store.fonts */
    _applyFontsFromTemplate(data: ITemplate, merge = false) {
      const globalFonts = fonts.globalFonts;
      const fontFamilies = getJSONFontFamily(data.objects);
      const intersection = globalFonts.filter(bItem => fontFamilies.some(aItem => aItem.fontFamily === bItem.fontFamily));

      if (!intersection.length) {
        console.warn('没有从全局字体库匹配到对应字体，看是否是已经录入到字体库中', intersection);
      }

      const incoming = intersection.length ? intersection : fontFamilies;
      if (merge) {
        const existing = getSnapshot(self.fonts) as Array<{ fontFamily: string }>;
        const byFamily = new Map(existing.map(font => [font.fontFamily, font]));
        incoming.forEach(font => {
          if (font?.fontFamily) {
            byFamily.set(font.fontFamily, font);
          }
        });
        self.fonts = cast(Array.from(byFamily.values()));
      } else {
        self.fonts = cast(incoming);
      }
    },
    /** 合并文档级 fonts（append / replace-page 用） */
    _mergeDocumentFonts(incomingFonts: unknown[], merge: boolean) {
      if (!incomingFonts.length) return;
      if (!merge) {
        self.fonts = cast(incomingFonts as any);
        return;
      }
      const existing = getSnapshot(self.fonts) as Array<{ fontFamily: string }>;
      const byFamily = new Map(existing.map(font => [font.fontFamily, font]));
      incomingFonts.forEach(font => {
        const entry = font as { fontFamily?: string };
        if (entry?.fontFamily && !byFamily.has(entry.fontFamily)) {
          byFamily.set(entry.fontFamily, font as { fontFamily: string });
        }
      });
      self.fonts = cast(Array.from(byFamily.values()));
    },
    /** 重命名页（仅 UI 元数据，不进导出 JSON） */
    renamePage(id: string, name: string) {
      const page = self.pages.find(item => item.id === id);
      if (page) {
        page.name = name;
      }
    },
  }))
  .actions(self => ({
    /** 压入文档级历史（操作前调用；会先 commit 当前画布） */
    _pushDocumentHistory(type: DocumentHistoryType) {
      if (self._applyingDocumentHistory || !self.editor) return;
      if (self.pages.length > 0) {
        self._commitActivePage();
      }
      const entry = createDocumentHistoryEntry(type, {
        pages: getSnapshot(self.pages) as PageSnapshot[],
        activePageId: self.activePageId,
        width: self.width,
        height: self.height,
      });
      const next = pushUnifiedHistory(self._historyUndos, self._historyRedos, {
        kind: 'document',
        entry,
      });
      self._historyUndos = next.undos;
      self._historyRedos = next.redos;
    },
    /** 清空统一历史（整包 loadJSON replace 时） */
    _clearDocumentHistory() {
      self._historyUndos = [];
      self._historyRedos = [];
      self._pageHistoryCache = {};
      self._lastCanvasUndoCount = 0;
      self._canvasHasUndo = false;
      self._canvasHasRedo = false;
    },
    /** 用文档快照整表替换 pages，并热加载 active 页（不走 setActivePage，避免二次 commit） */
    _restoreDocumentSnapshot: flow(function* (entry: DocumentHistoryEntry) {
      if (!self.editor) return;
      self._applyingDocumentHistory = true;
      self._switchingPage = true;
      try {
        const leavingId = self.activePageId;
        if (leavingId) {
          self._savePageHistoryCache(leavingId);
        }

        self.pages.clear();
        entry.pages.forEach(page => {
          self.pages.push({
            id: page.id,
            name: page.name,
            width: page.width,
            height: page.height,
            thumbnail: page.thumbnail || '',
            data: page.data ? deepClone(page.data) : null,
          });
        });
        self.width = entry.width;
        self.height = entry.height;

        const targetId = entry.activePageId || self.pages[0]?.id || '';
        const target = self.pages.find(page => page.id === targetId) ?? self.pages[0];
        if (!target?.data) {
          self.activePageId = targetId;
          return;
        }

        self.selectElements([]);
        const workarea = yield self.editor.sceneHandler.switchScene(deepClone(target.data), {
          toId: target.id,
        });
        self.activePageId = target.id;
        if (workarea) {
          self.width = workarea.width;
          self.height = workarea.height;
          self.backgroundColor = workarea.fill;
        }
        yield self.refreshPageThumbnail(target.id, { force: true });
        // switchScene → history.init 后还原该页离开前的画布栈
        self._restorePageHistoryCache(target.id);
      } finally {
        self._switchingPage = false;
        self._applyingDocumentHistory = false;
      }
    }),
  }))
  .actions(self => ({
    /** 调整 pages 数组顺序（不切画布） */
    movePage(fromIndex: number, toIndex: number) {
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= self.pages.length || toIndex >= self.pages.length) {
        return;
      }
      if (fromIndex === toIndex) return;
      self._pushDocumentHistory('move-page');
      const [page] = self.pages.splice(fromIndex, 1);
      self.pages.splice(toIndex, 0, page);
    },
  }))
  .actions(self => ({
    /**
     * 保证至少有一页：
     * - pages 为空：从当前画布导出作为 Page 1
     * - 已有页：同步提交当前画布到 active 页
     * Workspace 就绪后、Pages 挂载、空白创建流程结束时应调用。
     */
    ensurePagesInitialized() {
      if (!self.editor) return;
      if (self.pages.length === 0) {
        const id = createPageId();
        const data = self.editor.sceneHandler.exportToJSON();
        self.pages.push({
          id,
          name: 'Page 1',
          width: self.width,
          height: self.height,
          thumbnail: '',
          data,
        });
        self.activePageId = id;
        return;
      }
      self._commitActivePage();
    },
  }))
  .actions(self => ({
    /** @deprecated 使用 ensurePagesInitialized */
    ensureScenesInitialized() {
      self.ensurePagesInitialized();
    },
  }))
  .actions(self => ({
    /**
     * 切页事务：
     * 1) 提交当前页 JSON + 刷新缩略图
     * 2) 清选区 → switchScene(深拷贝目标 data)
     * 3) 更新 activePageId / 宽高 / 背景 → 刷新新页缩略图
     */
    setActivePage: flow(function* (id: string) {
      if (!self.editor || id === self.activePageId) return;
      const target = self.pages.find(item => item.id === id);
      if (!target?.data) return;

      self.ensurePagesInitialized();
      self._commitActivePage();
      // 必须在 _switchingPage 之前刷离开页，且备份，防止切页期间防抖刷新写入空白图
      yield self.refreshPageThumbnail();
      const fromId = self.activePageId;
      const leavingThumbBackup = self.pages.find(item => item.id === fromId)?.thumbnail || '';

      self._switchingPage = true;
      try {
        if (fromId) {
          self._savePageHistoryCache(fromId);
        }

        self.selectElements([]);
        const workarea = yield self.editor.sceneHandler.switchScene(deepClone(target.data), { fromId, toId: id });
        self.activePageId = id;

        if (workarea) {
          self.width = workarea.width;
          self.height = workarea.height;
          self.backgroundColor = workarea.fill;
        }

        yield self.refreshPageThumbnail(id, { force: true });
        self._restorePageHistoryCache(id);

        if (fromId && leavingThumbBackup) {
          const left = self.pages.find(item => item.id === fromId);
          if (left && !left.thumbnail) {
            left.thumbnail = leavingThumbBackup;
          }
        }
      } finally {
        self._switchingPage = false;
      }
    }),
  }))
  .actions(self => ({
    /**
     * 删除一页（至少保留 1 页）。
     * 若删的是当前页：先切到上一页（无则下一页），再 destroy，避免画布悬空。
     */
    deletePage: flow(function* (id: string) {
      if (self.pages.length <= 1) return;
      const index = self.pages.findIndex(item => item.id === id);
      if (index < 0) return;

      if (self.activePageId === id) {
        const fallback = self.pages[index - 1] ?? self.pages[index + 1];
        if (!fallback?.data) return;
        self._pushDocumentHistory('delete-page');
        yield self.setActivePage(fallback.id);
      } else {
        self._pushDocumentHistory('delete-page');
      }

      const removeIndex = self.pages.findIndex(item => item.id === id);
      if (removeIndex >= 0) {
        destroy(self.pages[removeIndex]);
      }
    }),
    /**
     * 复制一页：提交源页 → 深拷贝 data → 追加新页并切过去。
     * 必须深拷贝，否则与源页共享引用，编辑会互相污染。
     */
    clonePage: flow(function* (id?: string) {
      if (!self.editor) return;
      self.ensurePagesInitialized();
      self._commitActivePage();
      const sourceId = id ?? self.activePageId;
      const source = self.pages.find(item => item.id === sourceId);
      if (!source?.data) return;

      self._pushDocumentHistory('clone-page');

      const newId = createPageId();
      self.pages.push({
        id: newId,
        name: `${source.name} copy`,
        width: source.width,
        height: source.height,
        thumbnail: source.thumbnail,
        data: deepClone(source.data),
      });
      yield self.setActivePage(newId);
      return newId;
    }),
    /**
     * 新建空白页：继承当前尺寸与背景 → createBlankScene → 切过去。
     */
    addPage: flow(function* (partial?: { name?: string; width?: number; height?: number }) {
      if (!self.editor) return;
      self.ensurePagesInitialized();
      self._commitActivePage();
      yield self.refreshPageThumbnail();

      self._pushDocumentHistory('add-page');

      const id = createPageId();
      const width = partial?.width ?? self.width;
      const height = partial?.height ?? self.height;
      const name = partial?.name ?? `Page ${self.pages.length + 1}`;
      const data = self.editor.sceneHandler.createBlankScene({
        width,
        height,
        background: self.backgroundColor,
      });

      self.pages.push({
        id,
        name,
        width,
        height,
        thumbnail: '',
        data,
      });
      yield self.setActivePage(id);
      return id;
    }),
  }))
  .actions(self => ({
    /** 文档级撤销：恢复 pages[] + activePageId */
    undoDocument: flow(function* () {
      const last = self._historyUndos[self._historyUndos.length - 1];
      if (!self.editor || last?.kind !== 'document') return;
      self._commitActivePage();
      const current = createDocumentHistoryEntry('add-page', {
        pages: getSnapshot(self.pages) as PageSnapshot[],
        activePageId: self.activePageId,
        width: self.width,
        height: self.height,
      });
      self._historyUndos = self._historyUndos.slice(0, -1);
      self._historyRedos = [...self._historyRedos, { kind: 'document', entry: current }];
      yield self._restoreDocumentSnapshot(last.entry);
    }),
    /** 文档级重做 */
    redoDocument: flow(function* () {
      const last = self._historyRedos[self._historyRedos.length - 1];
      if (!self.editor || last?.kind !== 'document') return;
      self._commitActivePage();
      const current = createDocumentHistoryEntry('add-page', {
        pages: getSnapshot(self.pages) as PageSnapshot[],
        activePageId: self.activePageId,
        width: self.width,
        height: self.height,
      });
      self._historyRedos = self._historyRedos.slice(0, -1);
      self._historyUndos = [...self._historyUndos, { kind: 'document', entry: current }];
      yield self._restoreDocumentSnapshot(last.entry);
    }),
  }))
  .actions(self => ({
    /**
     * 统一撤销：按时间线倒序（后发生的先撤）。
     * 删页后再编辑当前页 → 先撤编辑，再撤删页。
     * 改字后再删页 → 先恢复页，再继续撤改字（按页画布栈缓存）。
     */
    undo: flow(function* () {
      const last = self._historyUndos[self._historyUndos.length - 1];
      if (!last) return;

      if (last.kind === 'document') {
        yield self.undoDocument();
        return;
      }

      self._applyingDocumentHistory = true;
      try {
        // 跨页：先切回标记所属页（会还原该页画布栈缓存）
        if (last.pageId && last.pageId !== self.activePageId) {
          const exists = self.pages.some(page => page.id === last.pageId);
          if (!exists) return;
          yield self.setActivePage(last.pageId);
        }

        self._historyUndos = self._historyUndos.slice(0, -1);
        self._historyRedos = [...self._historyRedos, { kind: 'canvas', pageId: last.pageId }];
        self.editor?.historyHandler.undo();
        // 同步缓存，便于再次切走后仍能继续 redo/undo
        if (last.pageId) {
          self._savePageHistoryCache(last.pageId);
        }
        const status = self.editor?.historyHandler.getStatus();
        self._lastCanvasUndoCount = status?.undos.length ?? 0;
        self._canvasHasUndo = status?.hasUndo ?? false;
        self._canvasHasRedo = status?.hasRedo ?? false;
      } finally {
        self._applyingDocumentHistory = false;
      }
    }),
    /** 统一重做：与 undo 对称 */
    redo: flow(function* () {
      const last = self._historyRedos[self._historyRedos.length - 1];
      if (!last) return;

      if (last.kind === 'document') {
        yield self.redoDocument();
        return;
      }

      self._applyingDocumentHistory = true;
      try {
        if (last.pageId && last.pageId !== self.activePageId) {
          const exists = self.pages.some(page => page.id === last.pageId);
          if (!exists) return;
          yield self.setActivePage(last.pageId);
        }

        self._historyRedos = self._historyRedos.slice(0, -1);
        self._historyUndos = [...self._historyUndos, { kind: 'canvas', pageId: last.pageId }];
        self.editor?.historyHandler.redo();
        if (last.pageId) {
          self._savePageHistoryCache(last.pageId);
        }
        const status = self.editor?.historyHandler.getStatus();
        self._lastCanvasUndoCount = status?.undos.length ?? 0;
        self._canvasHasUndo = status?.hasUndo ?? false;
        self._canvasHasRedo = status?.hasRedo ?? false;
      } finally {
        self._applyingDocumentHistory = false;
      }
    }),
  }))
  .actions(self => ({
    /** @deprecated 使用 setActivePage */
    setActiveScene: flow(function* (id: string) {
      yield self.setActivePage(id);
    }),
    /** @deprecated */
    deleteScene: flow(function* (id: string) {
      yield self.deletePage(id);
    }),
    /** @deprecated */
    cloneScene: flow(function* (id?: string) {
      yield self.clonePage(id);
    }),
    /** @deprecated */
    addScene: flow(function* (partial?: { name?: string; width?: number; height?: number }) {
      yield self.addPage(partial);
    }),
    /** @deprecated */
    renameScene(id: string, name: string) {
      self.renamePage(id, name);
    },
    /** @deprecated */
    moveScene(fromIndex: number, toIndex: number) {
      self.movePage(fromIndex, toIndex);
    },
    /** @deprecated */
    refreshSceneThumbnail: flow(function* (pageId?: string) {
      yield self.refreshPageThumbnail(pageId);
    }),
  }))
  // —— 导入导出 ——
  .actions(self => ({
    /**
     * 把单页 ITemplate 灌进当前 canvas，并同步 store 宽高 / 背景 / 字体。
     * loadJSON 多页路径只对 active 页调用；单页路径直接调用。
     */
    _loadTemplateData: flow(function* (data: ITemplate, options?: { mergeFonts?: boolean }) {
      if (!self.editor) return null;

      self._applyFontsFromTemplate(data, options?.mergeFonts ?? false);

      const workarea = yield self.editor.sceneHandler.importFromJSON(data);
      if (workarea) {
        self.width = workarea.width;
        self.height = workarea.height;
        self.backgroundColor = workarea.fill;
      }
      return workarea;
    }),
    /** 当前页导出为 dataURL */
    async toDataURL(options?: ExportOptions) {
      return self.editor?.rendererHandler.toDataURL(options);
    },
    /** 当前页导出为 Blob */
    async toBlob(options?: ExportOptions) {
      return self.editor?.rendererHandler.toBlob(options);
    },
    /** 导出指定页为图片并下载；多页时逐页 switchScene 后恢复活动页 */
    saveAsImages: flow(function* (
      options: ExportOptions & {
        fileName?: string;
        pageIds: string[];
      }
    ) {
      if (!self.editor) return;

      const { fileName, pageIds, ...exportProps } = options;
      const format = exportProps.format || 'png';
      const baseName = (fileName || 'yitu').replace(/\.(png|jpe?g|webp)$/i, '');

      self._commitActivePage();
      const originalId = self.activePageId;
      const originalPage = self.pages.find(item => item.id === originalId);
      if (!originalPage?.data) return;

      const exportIds = pageIds.filter(id => {
        const page = self.pages.find(item => item.id === id);
        return Boolean(page?.data);
      });
      if (exportIds.length === 0) return;

      self._switchingPage = true;
      let currentSceneId = originalId;
      const files: Array<{ name: string; blob: Blob }> = [];
      try {
        for (const id of exportIds) {
          const page = self.pages.find(item => item.id === id);
          if (!page?.data) continue;
          const pageNumber = self.pages.findIndex(item => item.id === id) + 1;

          self.selectElements([]);
          const workarea = yield self.editor.sceneHandler.switchScene(deepClone(page.data), {
            fromId: currentSceneId,
            toId: id,
          });
          currentSceneId = id;
          if (workarea) {
            self.width = workarea.width;
            self.height = workarea.height;
            self.backgroundColor = workarea.fill;
          }

          const blob = yield self.editor.rendererHandler.toBlob(exportProps);
          if (!blob) continue;

          const entryName =
            exportIds.length > 1 ? `${baseName}-page-${pageNumber}.${format}` : `${baseName}.${format}`;
          files.push({ name: entryName, blob });
        }

        if (files.length === 1) {
          downloadFile(files[0].blob, files[0].name);
        } else if (files.length > 1) {
          const zip = new JSZip();
          files.forEach(file => {
            zip.file(file.name, file.blob);
          });
          const zipBlob = yield zip.generateAsync({ type: 'blob' });
          downloadFile(zipBlob, `${baseName}.zip`);
        }
      } finally {
        self.selectElements([]);
        const workarea = yield self.editor.sceneHandler.switchScene(deepClone(originalPage.data), {
          fromId: currentSceneId,
          toId: originalId,
        });
        self.activePageId = originalId;
        if (workarea) {
          self.width = workarea.width;
          self.height = workarea.height;
          self.backgroundColor = workarea.fill;
        }
        self._switchingPage = false;
      }
    }),
    /** 仅当前页画布 Fabric JSON（不含 pages 列表）；多页持久化用 toDocumentJSON */
    toJSON() {
      return self.editor?.rendererHandler.toJSON();
    },
    /**
     * 导出多页 DesignDocument：先 _commitActivePage，再 pageRecordForExport。
     * 业务保存 / 本地草稿 / 下载 JSON 应优先走此方法。
     */
    toDocumentJSON(): DesignDocument | null {
      if (!self.editor || self.pages.length === 0) return null;
      self._commitActivePage();
      const pages = getSnapshot(self.pages) as PageSnapshot[];
      return {
        width: self.width,
        height: self.height,
        fonts: getSnapshot(self.fonts),
        pages: pages.map(pageRecordForExport),
        activePageId: self.activePageId,
        unit: self.unit,
        dpi: self.dpi,
        custom: self.custom ?? null,
      };
    },
    /**
     * 本地草稿 / 调试：在 toDocumentJSON 基础上保留 pages[].thumbnail / name。
     * 业务下载 JSON 仍用 toDocumentJSON()。
     */
    toDraftJSON(): DesignDocument | null {
      if (!self.editor || self.pages.length === 0) return null;
      self._commitActivePage();
      const pages = getSnapshot(self.pages) as PageSnapshot[];
      return {
        width: self.width,
        height: self.height,
        fonts: getSnapshot(self.fonts),
        pages: pages.map(pageRecordFromSnapshot),
        activePageId: self.activePageId,
        unit: self.unit,
        dpi: self.dpi,
        custom: self.custom ?? null,
      };
    },
    /** 当前画布 toObject（与 toJSON 类似，走 rendererHandler） */
    toObject() {
      return self.editor?.rendererHandler.toObject();
    },
    /** @deprecated 空实现；清画布请用 objectsHandler / 切页逻辑 */
    clear() {},
  }))
  .actions(self => ({
    /** 导出当前页或指定页为图片并下载到本地 */
    async saveAsImage(
      options?: ExportOptions & {
        fileName?: string;
        pageIds?: string[];
        /**
         * 当导出尺寸超出客户端能力时的处理策略：
         * - 'warn'（默认）：发出 export:threshold-exceeded 事件 + notify warn，但继续导出
         * - 'block'：发出事件后直接返回，不执行导出（由 UI 层引导云渲染）
         */
        onExceedThreshold?: 'warn' | 'block';
      }
    ) {
      if (!self.editor) return;

      const { onExceedThreshold = 'warn', multiplier = 1, ...restOptions } = options ?? { multiplier: 1 };
      const check = self.editor.rendererHandler.checkExportFeasibility(multiplier);
      if (!check.feasible) {
        self.editor.emit('export:threshold-exceeded', check);
        _notify(
          'warn',
          `导出尺寸 ${check.exportWidth} × ${check.exportHeight} px 超出客户端能力，建议使用服务端渲染`
        );
        if (onExceedThreshold === 'block') return;
      }
      options = { ...(restOptions as ExportOptions & { fileName?: string; pageIds?: string[] }), multiplier };

      const { fileName, pageIds, ...exportProps } = options || { multiplier: 1 };
      const format = exportProps.format || 'png';
      const baseName = (fileName || 'yitu').replace(/\.(png|jpe?g|webp)$/i, '');

      self._commitActivePage();

      const exportIds =
        pageIds?.filter(id => self.pages.some(page => page.id === id && page.data)) ??
        (self.activePageId ? [self.activePageId] : []);

      if (exportIds.length === 0) return;

      const needsMultiPageExport =
        exportIds.length > 1 || (exportIds.length === 1 && exportIds[0] !== self.activePageId);

      if (needsMultiPageExport) {
        await self.saveAsImages({ fileName, pageIds: exportIds, ...exportProps });
        return;
      }

      const blob = await self.editor.rendererHandler.toBlob(exportProps);
      if (!blob) return;
      downloadFile(blob, `${baseName}.${format}`);
    },
  }))
  .actions(self => ({
    /** 下载多页工程 JSON（toDocumentJSON）；无 pages 时退回单页 toJSON */
    saveAsJSON(fileName?: string) {
      const doc = self.toDocumentJSON();
      const payload = doc ?? self.toJSON();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      downloadFile(blob, fileName || 'design.json');
    },
  }))
  .actions(self => ({
    /** 整文档替换（loadJSON mode: replace 的内部实现） */
    _loadJSONReplace: flow(function* (parsed: ParsedDocumentInput) {
      if (parsed.kind === 'document') {
        const doc = parsed.doc;
        self.pages.clear();
        doc.pages.forEach(pageRecord => {
          const template = templateFromPageRecord(pageRecord, doc.width, doc.height);
          self.pages.push({
            id: pageRecord.id,
            name: pageRecord.name || `Page ${self.pages.length + 1}`,
            width: typeof pageRecord.width === 'number' ? pageRecord.width : doc.width,
            height: typeof pageRecord.height === 'number' ? pageRecord.height : doc.height,
            thumbnail: resolvePageThumbnail(pageRecord),
            data: template,
          });
        });
        self.activePageId = doc.activePageId || self.pages[0]?.id || '';
        self.width = doc.width;
        self.height = doc.height;
        if (doc.unit) self.unit = doc.unit;
        if (doc.dpi) self.dpi = doc.dpi;
        if (doc.fonts?.length) {
          self.fonts = cast(doc.fonts as any);
        }

        const activePage = self.pages.find(page => page.id === self.activePageId) ?? self.pages[0];
        if (!activePage?.data) return;

        self.activePageId = activePage.id;
        yield self._loadTemplateData(activePage.data);
        yield self.refreshPageThumbnail();
        yield self.hydrateMissingThumbnails();
        return;
      }

      const templateThumb = resolveTemplateThumbnail(parsed.template as unknown as Record<string, unknown>);
      yield self._loadTemplateData(parsed.template);
      self.pages.clear();
      self.activePageId = '';
      self.ensurePagesInitialized();
      if (templateThumb && self.activePage) {
        self.activePage.thumbnail = templateThumb;
      }
      yield self.refreshPageThumbnail();
    }),
    /** 追加页到 pages[] 末尾或指定位置（loadJSON mode: append） */
    _loadJSONAppend: flow(function* (parsed: ParsedDocumentInput, options?: LoadJSONOptions) {
      const snapshots = pagesFromParsedInput(parsed, {
        regenerateIds: true,
        startNameIndex: self.pages.length + 1,
      });
      if (!snapshots.length) return;

      self._pushDocumentHistory('import-page');

      const insertAt = options?.insertAt ?? 'end';
      let insertIndex = insertAt === 'end' ? self.pages.length : insertAt;
      if (insertIndex < 0) insertIndex = 0;
      if (insertIndex > self.pages.length) insertIndex = self.pages.length;

      const addedIds: string[] = [];
      snapshots.forEach(snapshot => {
        self.pages.splice(insertIndex, 0, {
          id: snapshot.id,
          name: snapshot.name,
          width: snapshot.width,
          height: snapshot.height,
          thumbnail: snapshot.thumbnail || '',
          data: snapshot.data,
        });
        addedIds.push(snapshot.id);
        insertIndex += 1;
      });

      self._mergeDocumentFonts(fontsFromParsedInput(parsed), options?.mergeFonts ?? true);

      const leavingId = self.activePageId;
      const leavingPage = self.pages.find(item => item.id === leavingId);
      // 追加新页前，先把当前页缩略图刷一次（画布此时仍是旧页内容）
      // 必须在 setActivePage 之前刷，否则 switchScene 后旧页缩略图就无从获取
      yield self.refreshPageThumbnail();
      const leavingThumbBackup = leavingPage?.thumbnail || '';

      const activate = options?.activate ?? true;
      const targetId = addedIds[addedIds.length - 1];
      if (activate && targetId) {
        yield self.setActivePage(targetId);
        if (leavingId && leavingThumbBackup) {
          const left = self.pages.find(item => item.id === leavingId);
          if (left && !left.thumbnail) {
            left.thumbnail = leavingThumbBackup;
          }
        }
        const target = self.pages.find(page => page.id === targetId);
        if (target?.data) {
          self._applyFontsFromTemplate(target.data, options?.mergeFonts ?? true);
        }
      } else {
        yield self.hydrateMissingThumbnails();
      }
      return addedIds;
    }),
    /** 替换指定页内容（loadJSON mode: replace-page） */
    _loadJSONReplacePage: flow(function* (parsed: ParsedDocumentInput, options?: LoadJSONOptions) {
      const template = singleTemplateFromParsedInput(parsed);
      if (!template) return;

      const targetId = options?.pageId ?? self.activePageId;
      const page = self.pages.find(item => item.id === targetId);
      if (!page) {
        console.warn('[ydesign] loadJSON replace-page: 找不到目标页', targetId);
        return;
      }

      self._pushDocumentHistory('replace-page');

      const raw = template as unknown as Record<string, unknown>;
      const snapshot = pageSnapshotFromTemplate(template, {
        id: page.id,
        name: typeof raw.name === 'string' && raw.name ? raw.name : page.name,
      });

      page.data = snapshot.data;
      page.width = snapshot.width;
      page.height = snapshot.height;
      if (snapshot.thumbnail) {
        page.thumbnail = snapshot.thumbnail;
      }
      if (typeof raw.name === 'string' && raw.name) {
        page.name = raw.name;
      }

      self._mergeDocumentFonts(fontsFromParsedInput(parsed), options?.mergeFonts ?? true);

      const activate = options?.activate ?? targetId === self.activePageId;
      if (activate) {
        yield self._loadTemplateData(template, { mergeFonts: options?.mergeFonts ?? true });
        yield self.refreshPageThumbnail();
      }
      return page.id;
    }),
  }))
  .actions(self => ({
    /**
     * 加载设计稿（第二参数决定「数据落点」）：
     *
     * | mode | 行为 |
     * |------|------|
     * | replace（默认） | 整包替换 pages[]；旧单页 JSON 包装成 Page 1 |
     * | append | 保留现有页，追加 1 页（旧 JSON）或全部 pages（新 JSON） |
     * | replace-page | 替换指定页内容；多页 JSON 只取其 active 页 |
     *
     * 语法糖：`importPage` ≡ append；`replacePage` ≡ replace-page。
     * 兼容旧 ydesign-document / scenes 信封（见 parseDocumentInput）。
     */
    loadJSON: flow(function* (
      data: ITemplate | DesignDocument | LegacyYdesignDocument | Record<string, unknown>,
      options?: LoadJSONOptions
    ) {
      if (!self.editor) return;

      const parsed = parseDocumentInput(data);
      if (!parsed) {
        console.warn('[ydesign] loadJSON: 无法识别的 JSON 格式');
        return;
      }

      const mode = options?.mode ?? 'replace';
      if (mode === 'replace') {
        self._clearDocumentHistory();
        yield self._loadJSONReplace(parsed);
        return;
      }

      self.ensurePagesInitialized();
      self._commitActivePage();

      if (mode === 'append') {
        return yield self._loadJSONAppend(parsed, options);
      }

      if (mode === 'replace-page') {
        return yield self._loadJSONReplacePage(parsed, options);
      }
    }),
  }))
  .actions(self => ({
    /** 追加页：旧单页 / 新多页 JSON 均可；默认切到新增的最后一页 */
    importPage: flow(function* (
      data: ITemplate | DesignDocument | LegacyYdesignDocument | Record<string, unknown>,
      options?: Omit<LoadJSONOptions, 'mode'>
    ) {
      return yield self.loadJSON(data, { ...options, mode: 'append' });
    }),
    /** 替换页：默认替换当前活动页并刷新画布 */
    replacePage: flow(function* (
      data: ITemplate | DesignDocument | LegacyYdesignDocument | Record<string, unknown>,
      options?: Omit<LoadJSONOptions, 'mode'>
    ) {
      return yield self.loadJSON(data, { ...options, mode: 'replace-page' });
    }),
  }))
  // —— 字体 ——
  .actions(self => ({
    /** 从 store.fonts 移除指定 fontFamily */
    removeFont(fontFamily: string) {
      self.fonts
        .filter(item => item.fontFamily === fontFamily)
        .forEach(e => {
          destroy(e);
        });
    },
    /** 登记并加载字体（先 remove 同名再 push） */
    addFont(font: fonts.FONT) {
      this.removeFont(font.fontFamily);
      self.fonts.push(font);
      this.loadFont(font.fontFamily);
    },
    /**
     * 加载字体（注入 CSS 并等待字体可用）
     * @param fontFamily - 字体名称
     */
    async loadFont(fontFamily: string) {
      // 查找字体配置：优先从 store 中查找，其次从全局字体中查找
      const fontConfig = self.fonts.find(f => f.fontFamily === fontFamily) || fonts.globalFonts.find(f => f.fontFamily === fontFamily);

      // 默认字体变体
      const defaultStyles = [
        { fontStyle: 'normal', fontWeight: 'normal' },
        { fontStyle: 'normal', fontWeight: 'bold' },
      ];

      let stylesToLoad = defaultStyles;

      if (fontConfig) {
        // 自定义字体：使用配置的样式，并注入 @font-face
        if (fontConfig.styles) {
          stylesToLoad = fontConfig.styles.map((style: { fontStyle?: string; fontWeight?: string }) => ({
            fontStyle: style.fontStyle || 'normal',
            fontWeight: style.fontWeight || 'normal',
          }));
        }
        fonts.injectCustomFont(fontConfig);
      } else {
        // Google 字体：通过 <link> 标签加载
        fonts.injectGoogleFont(fontFamily);
      }

      // 等待所有字体变体加载完成
      return Promise.all(stylesToLoad.map(style => fonts.loadFont(fontFamily, style.fontStyle, style.fontWeight)));
    },
  }))
  .actions(self => ({
    /** MST 生命周期：fonts 新增时自动 loadFont */
    afterCreate() {
      reaction(
        () => self.fonts.map(f => f.fontFamily),
        (current, previous) => {
          const added = current.filter(f => !previous.includes(f));
          added.forEach(fontFamily => self.loadFont(fontFamily));
        }
      );
    },
  }))
  .actions(self => ({
    /**
     * 订阅 store 变更。目前仅支持 eventName === 'change'：
     * 监听 **当前页** `objects` 快照变化（深度对比），用于自动保存。
     * 切页会整体替换 objects，也会触发一次 change。
     */
    on(eventName: any, callback: any) {
      if (eventName === 'change') {
        let beforeObjects = getSnapshot(self.objects);
        return onSnapshot(self.objects, objects => {
          const afterObjects = objects;
          if (!isEqual(beforeObjects, afterObjects)) {
            beforeObjects = afterObjects;
            callback(afterObjects);
          }
        });
      }
    },
  }));

export type StoreType = Instance<typeof Store>;
export interface StoreProps {
  /** 创建标识 / license key，写入 store._key */
  key: string;
  /** 业务鉴权 token（可选） */
  token?: string;
}

let TOKEN = observable({ token: '' });

/** 读取创建 store 时注入的 token（业务请求用） */
export const getToken = () => toJS(TOKEN);

/** 创建编辑器 Store 实例 */
export function createStore({ key, token }: StoreProps) {
  TOKEN = { token: token ?? '' };
  return Store.create({
    _key: key,
    token: token ?? '',
  });
}

export default createStore;
