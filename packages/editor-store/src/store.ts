import type { FabricObject, ITemplate } from '@ydesign/core';

import { Editor } from '@ydesign/core';

import { types, Instance, cast, flow, destroy, getSnapshot, onSnapshot } from 'mobx-state-tree';
import { downloadFile } from './utils/download';
import * as fonts from './utils/fonts';
import { observable, toJS, reaction } from 'mobx';
import { isEqual } from 'es-toolkit/compat';
import { getJSONFontFamily } from './utils/index';
import {
  createPageId,
  deepClone,
  normalizePageSnapshot,
  pageRecordForExport,
  pageRecordFromSnapshot,
  parseDocumentInput,
  templateFromPageRecord,
  isLegacyYdesignDocument,
  type DesignDocument,
  type LegacyYdesignDocument,
  type PageSnapshot,
} from './document';

export type { DesignDocument, PageSnapshot, LegacyYdesignDocument as YdesignDocument };
export { isLegacyYdesignDocument as isYdesignDocument };
export { deepClone, createPageId, pageRecordFromSnapshot, pageRecordForExport, templateFromPageRecord };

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
 * 三个对象要搞清楚关系
 *  1. selectedElementsIds: 选中的元素id数组
 *  2. selectedElements: 会根据ids返回元素实例
 *  3. selectElements: 设置 ids 的
 *  4. selectedShapes:
 */
export const Store = types
  .model('Store', {
    name: 'yitu-design',
    token: '',
    workspaceId: '',
    width: 1080,
    height: 1080,
    scale: 1,
    scaleToFit: 1,
    unit: 'px',
    dpi: 72,
    bleed: 0,
    bleedVisible: false,
    rulesVisible: false,
    openedSidePanel: '',
    selectedElementsIds: types.array(types.string),
    backgroundColor: types.optional(types.union(types.string, types.frozen<Record<string, any>>()), '#fff'),
    fonts: types.array(Font),
    editor: types.frozen<Editor | null>(null),
    custom: types.frozen(),
    objects: types.array(types.frozen()), // 这里还是不行存fabric的实例，所有的数据都是响应式的
    _key: '',
    _updateTrigger: 0, // 用于强制触发更新（通过事件驱动）
    _updateFontSize: 0, // 用于强制触发字体大小更新
    pages: types.array(Page),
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
    // 当前选中的元素，会根据ids返回元素实例
    get selectedElements(): FabricObject[] {
      const _trigger = self._updateTrigger;
      console.log('_trigger都变化是触发聚焦元素的刷新 ---> ', _trigger);
      return self.selectedElementsIds.map(id => self.editor?.objectsHandler.findOneById(id));
    },
    get activePage() {
      return self.pages.find(page => page.id === self.activePageId) ?? null;
    },
    /** @deprecated 使用 activePage */
    get activeScene() {
      return self.pages.find(page => page.id === self.activePageId) ?? null;
    },
  }))
  .views(self => ({
    // 递归获取选中的元素
    get selectedShapes() {
      const t: FabricObject[] = [];
      forEveryChild({ objects: self.selectedElements }, (e: FabricObject) => {
        'group' !== e?.type && t.push(e);
      });
      return t;
    },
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
    getElementById(id: string) {
      return self.editor?.objectsHandler.findOneById(id);
    },
  }))
  // UI层的
  .actions(self => ({
    _setEditor(editor: Editor) {
      self.editor = editor;
    },
    _triggerUpdate() {
      self._updateTrigger = self._updateTrigger + 1;
    },
    _fontSizeUpdate() {
      self._updateFontSize = self._updateFontSize + 1;
    },
    // 仅更新 store 中的背景色（不触发画布更新，用于撤销重做同步）
    _syncBackgroundColor(color: any) {
      self.backgroundColor = color;
    },
    _workareaSizeChanged(width: number, height: number) {
      self.width = width || self.width;
      self.height = height || self.height;
    },
  }))
  // UI层的
  .actions(self => ({
    setBackgroundColor(color: string | Record<string, any>, isHistory?: boolean) {
      // UI层的更新
      self.backgroundColor = color;
      // 画布层的更新
      self.editor?.workareaHandler.setWorkareaBgColor(color, isHistory);
    },
    // 修改属性
    set(options: any, element?: FabricObject) {
      self.editor?.objectsHandler.update(options, element?.id);
    },
    // 设置单位
    setUnit({ unit, dpi }: { unit: any; dpi?: any }) {
      self.unit = unit || self.unit;
      self.dpi = dpi || self.dpi;
    },
    setObjects(objects: any) {
      self.objects = objects;
    },
    selectElements(ids: string[]) {
      self.selectedElementsIds = cast(ids);
    },
    openSidePanel(t: string) {
      if (self.openedSidePanel !== t) {
        self.openedSidePanel = t;
      }
    },
    deleteElements(ids: string[]) {
      ids.forEach(id => {
        self.editor?.objectsHandler.remove(id);
      });
    },
    setScale(scale: number) {
      self.scale = scale;
    },
    clone() {
      self.editor?.objectsHandler.clone();
    },
    /**
     * 添加jsons元素
     * @param options 元素json数据
     * @param isHistory 是否记录历史
     * @param autoSelect 添加后是否选中，默认 true
     * @returns
     */
    addElement(options: any, isHistory?: boolean, autoSelect?: boolean) {
      console.log('添加json数据', options);
      return self.editor?.objectsHandler.addJson(options, isHistory, autoSelect);
    },
    // 设置画布的尺寸
    setSize({ width, height }: { width: number; height: number; useMagic?: boolean }) {
      // 画布的设置
      self.editor?.workareaHandler.setSize({ width, height });
    },
    // 订阅 editor 事件
    setupEditorListeners() {
      if (!self.editor) return;
      self.editor.on('object:modified', () => {
        self._triggerUpdate();
      });
      self.editor.on('textbox:modified', () => {
        self._fontSizeUpdate();
      });
      // 撤销重做时同步背景色到 UI
      self.editor.on('history:changed', (data: any) => {
        if (data?.backgroundColor !== undefined) {
          self._syncBackgroundColor(data.backgroundColor);
        }
      });
      self.editor.on('workarea:changed', ({ target }: { target: { width: number; height: number } }) => {
        self._workareaSizeChanged(target.width, target.height);
      });
      self.editor.on('workarea:max-size', (target: { maxWidth: number; maxHeight: number }) => {
        _notify('info', `最大宽度：${target.maxWidth}，最大高度：${target.maxHeight}`);
      });
    },
  }))
  // 图层管理
  .actions(self => ({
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
  // 图层管理
  .actions(self => ({
    // 可否往上
    canMoveElementsUp(ids: Array<string>) {
      let canMove = false;
      self._forEachElementUp(ids, () => {
        canMove = true;
      });
      return canMove;
    },
    // 往上移动
    moveElementsUp(ids: Array<string>) {
      if (!self.editor) return;

      const children = self.editor.layerHandler.getEffectiveLayers();

      // 获取每个元素的索引，并按索引降序排列（从大到小）
      const sortedIds = [...ids]
        .map(id => ({
          id,
          index: children.findIndex(e => e.id === id),
        }))
        .filter(item => item.index !== -1)
        .sort((a, b) => b.index - a.index) // 降序：索引大的先处理
        .map(item => item.id);

      // 按降序执行 bringForward
      sortedIds.forEach(id => {
        self.editor?.layerHandler.bringForward(id);
      });

      // 更新状态
      self._triggerUpdate();
    },
    // 可否到最上面
    canMoveElementsTop(ids: Array<string>) {
      return this.canMoveElementsUp(ids);
    },
    // 到最上面
    moveElementsTop(ids: Array<string>) {
      if (!self.editor) return;
      ids.forEach(id => {
        self.editor?.layerHandler.bringToFront(id);
      });
      self._triggerUpdate();
    },
    // 可否往下
    canMoveElementsDown(ids: Array<string>) {
      let canMove = false;
      self._forEachElementDown(ids, () => {
        canMove = true;
      });
      return canMove;
    },
    // 往下移动
    moveElementsDown(ids: Array<string>) {
      if (!self.editor) return;
      const children = self.editor.layerHandler.getEffectiveLayers();

      const sortedIds = [...ids]
        .map(id => ({ id, index: children.findIndex(e => e.id === id) }))
        .filter(item => item.index !== -1)
        .sort((a, b) => a.index - b.index) // 升序：索引小的先处理
        .map(item => item.id);

      sortedIds.forEach(id => {
        self.editor?.layerHandler.sendBackwards(id);
      });
      self._triggerUpdate();
    },
    // 可否到最底部
    canMoveElementsBottom(ids: Array<string>) {
      return this.canMoveElementsDown(ids);
    },
    // 到最底部
    moveElementsBottom(ids: Array<string>) {
      if (!self.editor) return;
      ids.forEach(id => {
        self.editor?.layerHandler.sendToBack(id);
      });
      self._triggerUpdate();
    },
    // 指定元素层级
    setElementZIndex() {},
  }))
  // 多页
  .actions(self => ({
    _commitActivePage() {
      if (!self.editor || !self.activePageId) return;
      const page = self.pages.find(item => item.id === self.activePageId);
      if (!page) return;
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
    refreshPageThumbnail: flow(function* (pageId?: string) {
      const id = pageId ?? self.activePageId;
      if (!self.editor || !id || id !== self.activePageId) return;
      const page = self.pages.find(item => item.id === id);
      if (!page) return;
      const thumbnail = yield self.editor.sceneHandler.toThumbnail({ multiplier: 0.2 });
      if (thumbnail) {
        page.thumbnail = thumbnail;
      }
    }),
    renamePage(id: string, name: string) {
      const page = self.pages.find(item => item.id === id);
      if (page) {
        page.name = name;
      }
    },
    movePage(fromIndex: number, toIndex: number) {
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= self.pages.length || toIndex >= self.pages.length) {
        return;
      }
      const [page] = self.pages.splice(fromIndex, 1);
      self.pages.splice(toIndex, 0, page);
    },
  }))
  .actions(self => ({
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
    /** @deprecated */
    ensureScenesInitialized() {
      self.ensurePagesInitialized();
    },
  }))
  .actions(self => ({
    setActivePage: flow(function* (id: string) {
      if (!self.editor || id === self.activePageId) return;
      const target = self.pages.find(item => item.id === id);
      if (!target?.data) return;

      self.ensurePagesInitialized();
      self._commitActivePage();
      yield self.refreshPageThumbnail();

      const fromId = self.activePageId;
      self.selectElements([]);
      const workarea = yield self.editor.sceneHandler.switchScene(deepClone(target.data), { fromId, toId: id });
      self.activePageId = id;

      if (workarea) {
        self.width = workarea.width;
        self.height = workarea.height;
        self.backgroundColor = workarea.fill;
      }

      yield self.refreshPageThumbnail(id);
    }),
  }))
  .actions(self => ({
    deletePage: flow(function* (id: string) {
      if (self.pages.length <= 1) return;
      const index = self.pages.findIndex(item => item.id === id);
      if (index < 0) return;

      if (self.activePageId === id) {
        const fallback = self.pages[index - 1] ?? self.pages[index + 1];
        if (!fallback?.data) return;
        yield self.setActivePage(fallback.id);
      }

      const removeIndex = self.pages.findIndex(item => item.id === id);
      if (removeIndex >= 0) {
        destroy(self.pages[removeIndex]);
      }
    }),
    clonePage: flow(function* (id?: string) {
      if (!self.editor) return;
      self.ensurePagesInitialized();
      self._commitActivePage();
      const sourceId = id ?? self.activePageId;
      const source = self.pages.find(item => item.id === sourceId);
      if (!source?.data) return;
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
    addPage: flow(function* (partial?: { name?: string; width?: number; height?: number }) {
      if (!self.editor) return;
      self.ensurePagesInitialized();
      self._commitActivePage();
      yield self.refreshPageThumbnail();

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
    /** @deprecated */
    setActiveScene: flow(function* (id: string) {
      yield self.setActivePage(id);
    }),
    deleteScene: flow(function* (id: string) {
      yield self.deletePage(id);
    }),
    cloneScene: flow(function* (id?: string) {
      yield self.clonePage(id);
    }),
    addScene: flow(function* (partial?: { name?: string; width?: number; height?: number }) {
      yield self.addPage(partial);
    }),
    renameScene(id: string, name: string) {
      self.renamePage(id, name);
    },
    moveScene(fromIndex: number, toIndex: number) {
      self.movePage(fromIndex, toIndex);
    },
    refreshSceneThumbnail: flow(function* (pageId?: string) {
      yield self.refreshPageThumbnail(pageId);
    }),
  }))
  // 导入导出
  .actions(self => ({
    _loadTemplateData: flow(function* (data: ITemplate) {
      if (!self.editor) return null;

      const globalFonts = fonts.globalFonts;
      const fontFamilies = getJSONFontFamily(data.objects);
      const intersection = globalFonts.filter(bItem => fontFamilies.some(aItem => aItem.fontFamily === bItem.fontFamily));

      if (!intersection.length) {
        console.warn('没有从全局字体库匹配到对应字体，看是否是已经录入到字体库中', intersection);
      }

      const workarea = yield self.editor.sceneHandler.importFromJSON(data);
      if (workarea) {
        self.width = workarea.width;
        self.height = workarea.height;
        self.backgroundColor = workarea.fill;
        self.fonts = cast(intersection.length ? intersection : fontFamilies);
      }
      return workarea;
    }),
    async toDataURL(options?: ExportOptions) {
      return self.editor?.rendererHandler.toDataURL(options);
    },
    async toBlob(options?: ExportOptions) {
      return self.editor?.rendererHandler.toBlob(options);
    },
    // 导出图到本地
    async saveAsImage(
      options?: ExportOptions & {
        fileName?: string;
      }
    ) {
      if (!self.editor) return;
      const { fileName, ...exportProps } = options || { multiplier: 1 };
      const blob = await self.editor.rendererHandler.toBlob(exportProps);
      if (!blob) return;
      // 下载到本地
      downloadFile(blob, fileName || 'yitu' + '.' + exportProps.format);
    },
    toJSON() {
      return self.editor?.rendererHandler.toJSON();
    },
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
    toObject() {
      return self.editor?.rendererHandler.toObject();
    },
    clear() {},
  }))
  .actions(self => ({
    saveAsJSON(fileName?: string) {
      const doc = self.toDocumentJSON();
      const payload = doc ?? self.toJSON();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      downloadFile(blob, fileName || 'design.json');
    },
  }))
  .actions(self => ({
    loadJSON: flow(function* (data: ITemplate | DesignDocument | LegacyYdesignDocument | Record<string, unknown>) {
      if (!self.editor) return;

      const parsed = parseDocumentInput(data);
      if (parsed?.kind === 'document') {
        const doc = parsed.doc;
        self.pages.clear();
        doc.pages.forEach(pageRecord => {
          const template = templateFromPageRecord(pageRecord, doc.width, doc.height);
          self.pages.push({
            id: pageRecord.id,
            name: pageRecord.name || `Page ${self.pages.length + 1}`,
            width: typeof pageRecord.width === 'number' ? pageRecord.width : doc.width,
            height: typeof pageRecord.height === 'number' ? pageRecord.height : doc.height,
            thumbnail: pageRecord.thumbnail || '',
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
        return;
      }

      if (parsed?.kind === 'template') {
        yield self._loadTemplateData(parsed.template);
        self.pages.clear();
        self.activePageId = '';
        self.ensurePagesInitialized();
        yield self.refreshPageThumbnail();
      }
    }),
  }))
  // 字体这块的处理
  .actions(self => ({
    removeFont(fontFamily: string) {
      self.fonts
        .filter(item => item.fontFamily === fontFamily)
        .forEach(e => {
          destroy(e);
        });
    },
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
  // 监听 fonts 变化，新增字体时自动加载
  .actions(self => ({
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
  // 监听数据变化
  .actions(self => ({
    on(eventName: any, callback: any) {
      if (eventName === 'change') {
        let beforeObjects = getSnapshot(self.objects);
        return onSnapshot(self.objects, objects => {
          const afterObjects = objects;
          // deepEqual 深度对比 有数据不一样才去做变化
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
  key: string;
  token?: string;
  workspaceId?: string;
}

let TOKEN = observable({ token: '', workspaceId: '' });

export const getToken = () => toJS(TOKEN);

export function createStore({ key, token, workspaceId }: StoreProps) {
  TOKEN = { token: token ?? '', workspaceId: workspaceId ?? '' };
  return Store.create({
    _key: key,
    token: token ?? '',
    workspaceId: workspaceId ?? '',
  });
}

export default createStore;
