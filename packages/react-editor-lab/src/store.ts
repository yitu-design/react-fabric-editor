import { action, makeObservable, observable } from 'mobx';
import {
  createCustomPlugin,
  createEditor,
  createGuidelinesPlugin,
  createWorkareaPlugin,
  FabricRenderer,
  type CoreEvents,
  type DesignPage,
  type EditorDocument,
  type HeadlessEditor,
} from '@ydesign/core';

type Panel = 'elements' | 'layers';
export type Change = Pick<CoreEvents['document:changed'], 'revision' | 'source' | 'changes'>;

export class EditorStore {
  readonly editor: HeadlessEditor;
  openedSidePanel: Panel = 'elements';

  constructor(document?: EditorDocument) {
    this.editor = createEditor({
      document,
      renderer: new FabricRenderer(),
      defaultPlugins: { viewport: { fitRatio: 0.88 } },
      plugins: [createWorkareaPlugin(), createCustomPlugin(), createGuidelinesPlugin()],
    });
    // 只观察 UI 字段，不代理 editor，也不复制它的快照。
    makeObservable(this, { openedSidePanel: observable, openSidePanel: action });
  }

  openSidePanel(panel: Panel) {
    this.openedSidePanel = panel;
  }

  addPage() {
    const { document, session } = this.editor.getState();
    const current = document.pages.find(page => page.id === session.activePageId)!;
    const page: DesignPage = {
      id: crypto.randomUUID(),
      width: current.width,
      height: current.height,
      background: '#ffffff',
      children: [],
    };
    this.editor.commands.addPage(page);
    this.editor.commands.setActivePage(page.id);
    return page.id;
  }

  undo() {
    return this.editor.commands.undo() as boolean;
  }

  redo() {
    return this.editor.commands.redo() as boolean;
  }

  toJSON() {
    return this.editor.toJSON();
  }

  loadJSON(input: unknown) {
    this.editor.commands.importJSON(input);
  }

  on(type: 'change', listener: (change: Change) => void) {
    if (type !== 'change') throw new Error(`Unknown event: ${type}`);
    return this.editor.on('document:changed', ({ source, revision, changes }) => {
      // 初始化载入、字体重排不是用户编辑，不触发宿主自动保存。
      if (source === 'command' || source === 'history') listener({ source, revision, changes });
    });
  }

  destroy() {
    return this.editor.destroy();
  }
}

export function createStore({ document }: { document?: EditorDocument } = {}) {
  return new EditorStore(document);
}
