import { action, makeObservable, observable, reaction } from 'mobx';
import {
  createCustomPlugin,
  createDrawPlugin,
  createEditor,
  createFabricEffectsPlugin,
  createGuidelinesPlugin,
  createImageCropPlugin,
  createInpaintPlugin,
  createResizePlugin,
  createRulerPlugin,
  createShapeControlsPlugin,
  createWorkareaPlugin,
  FabricRenderer,
  importDocument,
  type CoreEvents,
  type DesignElement,
  type DesignPage,
  type EditorDocument,
  type EditorPlugin,
  type FontResource,
  type HeadlessEditor,
  type Paint,
} from '@ydesign/core';
import { v4 as uuid } from 'uuid';
import { blobToDataURLAsync } from '../utils/blob';
import { getImageSize } from '../utils/image';
import { globalFonts } from './global-fonts';

export type { DesignElement, DesignPage, EditorDocument } from '@ydesign/core';
export * from './global-fonts';

export interface StoreProps {
  key?: string;
  showCredit?: boolean;
  width?: number;
  height?: number;
  background?: Paint;
  document?: EditorDocument;
  /** 不指定时跟随公共字体目录，传入时只使用该实例的目录。 */
  fonts?: readonly FontResource[];
  plugins?: readonly EditorPlugin[];
}

export type StoreChange = Pick<CoreEvents['document:changed'], 'source' | 'revision' | 'changes'>;
export type PageOptions = Partial<Pick<DesignPage, 'width' | 'height' | 'background' | 'name'>>;
export interface ExportOptions {
  pageId?: string;
  mimeType?: 'image/png' | 'image/jpeg' | 'image/webp';
  pixelRatio?: number;
  quality?: number;
  signal?: AbortSignal;
}

function copyElement(element: DesignElement): DesignElement {
  const id = uuid();
  return element.type === 'group'
    ? { ...element, id, children: element.children.map(copyElement) }
    : { ...element, id };
}

/** UI 门面。只有界面字段参与 MobX 观察，文档、历史、会话由 editor 独占。 */
export class Store {
  readonly editor: HeadlessEditor;
  readonly key: string;
  readonly showCredit: boolean;
  openedSidePanel = '';
  private readonly stopFontSync?: () => void;
  private keyboardActive = false;

  constructor(options: StoreProps = {}) {
    this.key = options.key ?? '';
    this.showCredit = options.showCredit ?? false;
    this.editor = createEditor({
      width: options.width,
      height: options.height,
      background: options.background,
      document: options.document && importDocument(options.document).document,
      renderer: new FabricRenderer(),
      defaultPlugins: {
        fonts: { catalog: options.fonts ?? globalFonts },
        hotkeys: { isActive: () => this.keyboardActive },
      },
      plugins: [
        createWorkareaPlugin(),
        createCustomPlugin(),
        createResizePlugin(),
        createRulerPlugin(),
        createGuidelinesPlugin(),
        createDrawPlugin(),
        createShapeControlsPlugin(),
        createFabricEffectsPlugin(),
        createImageCropPlugin(),
        createInpaintPlugin(),
        ...(options.plugins ?? []),
      ],
    });
    makeObservable(this, { openedSidePanel: observable, openSidePanel: action.bound });
    if (!options.fonts) {
      this.stopFontSync = reaction(
        () => globalFonts.slice(),
        catalog => this.editor.commands.setFontCatalog(catalog)
      );
    }
  }

  openSidePanel(name: string) {
    this.openedSidePanel = name;
  }

  /** 同页多个编辑器共享键盘，只有最近交互的工作区处理快捷键。 */
  bindKeyboard(container: HTMLElement) {
    const root = container.closest('.design-app-container') ?? container;
    const doc = container.ownerDocument;
    const activate = (event: Event) => {
      this.keyboardActive = event.composedPath().includes(root);
    };
    doc.addEventListener('pointerdown', activate, true);
    doc.addEventListener('focusin', activate, true);
    return () => {
      this.keyboardActive = false;
      doc.removeEventListener('pointerdown', activate, true);
      doc.removeEventListener('focusin', activate, true);
    };
  }

  // 供命令和宿主即时读取。React 渲染使用 usePages(store) 等 Hooks 订阅。
  get pages() { return this.editor.getState().document.pages; }
  get activePageId() { return this.editor.getState().session.activePageId; }
  get activePage() { return this.pages.find(page => page.id === this.activePageId)!; }
  get width() { return this.activePage.width; }
  get height() { return this.activePage.height; }
  get unit() { return this.editor.getState().document.unit ?? 'px'; }
  get dpi() { return this.editor.getState().document.dpi ?? 72; }
  get fonts() { return this.editor.getState().document.fonts; }
  get scale() { return this.editor.getState().session.viewport.zoom; }
  get selectedElements() {
    const { selectionIds } = this.editor.getState().session;
    return this.activePage.children.filter(element => selectionIds.includes(element.id));
  }

  addPage(options: PageOptions = {}) {
    const id = uuid();
    this.editor.commands.addPage({
      id,
      name: options.name ?? `Page ${this.pages.length + 1}`,
      width: options.width ?? this.width,
      height: options.height ?? this.height,
      background: options.background ?? '#ffffff',
      children: [],
    } satisfies DesignPage);
    this.setActivePage(id);
    return id;
  }

  clonePage(pageId = this.activePageId) {
    const index = this.pages.findIndex(page => page.id === pageId);
    if (index < 0) throw new Error(`Page "${pageId}" not found`);
    const page = this.pages[index];
    const id = uuid();
    this.editor.commands.addPage({ ...page, id, children: page.children.map(copyElement) }, index + 1);
    this.setActivePage(id);
    return id;
  }

  setActivePage(id: string) { this.editor.commands.setActivePage(id); }
  deletePage(id: string) { this.editor.commands.removePage(id); }
  setSize(size: { width: number; height: number; unit?: string; dpi?: number }) {
    this.editor.commands.updatePage(size);
  }
  setUnit(settings: Pick<EditorDocument, 'unit' | 'dpi'>) {
    this.editor.commands.updatePage(settings);
  }
  setBackgroundColor(background: Paint) { this.editor.commands.updatePage({ background }); }

  async addImage(input: { src: string; originalSrc?: string; width?: number; height?: number; x?: number; y?: number }) {
    const page = this.activePage;
    let { width, height } = input;
    if (width === undefined || height === undefined) {
      const image = await getImageSize(input.src);
      if (this.activePageId !== page.id) throw new Error('添加图片期间已切换页面');
      const ratio = width !== undefined ? width / image.width : height !== undefined ? height / image.height
        : Math.min(1, page.width / image.width, page.height / image.height);
      width = image.width * ratio;
      height = image.height * ratio;
    }
    const id = uuid();
    this.editor.commands.addImage({
      ...input, id, width, height,
      x: input.x ?? (page.width - width) / 2,
      y: input.y ?? (page.height - height) / 2,
    });
    this.editor.commands.select([id]);
    return id;
  }

  undo(): boolean { return this.editor.commands.undo(); }
  redo(): boolean { return this.editor.commands.redo(); }
  toJSON(): EditorDocument { return this.editor.toJSON(); }
  loadJSON(input: unknown) { this.editor.commands.importJSON(input); }

  async toDataURL({ mimeType = 'image/png', pixelRatio = 1, ...options }: ExportOptions = {}) {
    const blob: Blob = await this.editor.commands.exportImage({
      ...options, format: mimeType.slice('image/'.length) as 'png' | 'jpeg' | 'webp', multiplier: pixelRatio,
    });
    return blobToDataURLAsync(blob);
  }

  on(event: 'change', listener: (change: StoreChange) => void) {
    if (event !== 'change') throw new Error(`Unknown store event: ${event}`);
    return this.editor.on('document:changed', ({ source, revision, changes }) => {
      if (source === 'command' || source === 'history') listener({ source, revision, changes });
    });
  }

  destroy() {
    this.stopFontSync?.();
    return this.editor.destroy();
  }
}

export type StoreType = Store;
export function createStore(options?: StoreProps) {
  return new Store(options);
}

export default createStore;
