import { types, Instance } from 'mobx-state-tree';
import { Editor } from '@ydesign/core';

export const Store = types
  .model('Store', {
    width: 1080,
    height: 1080,
    scale: 1,
    scaleToFit: 1,
    unit: 'px',
    dpi: 72,
    openedSidePanel: '',
    editor: types.frozen<Editor | null>(null),
    _key: '',
  })
  .views(self => ({
    get selectedElements() {
      console.log('self', self);
      return [];
    },
    get selectedShapes() {
      return [];
    },
    get _hasCroppedImages() {
      return false;
    },
  }))
  .actions(self => ({
    setEditor(editor: Editor) {
      self.editor = editor;
    },
  }))
  .actions(self => ({
    openSidePanel(t: string) {
      if (self.openedSidePanel !== t) {
        self.openedSidePanel = t;
      }
    },
  }))
  .actions(self => ({
    setScale(scale: number) {
      self.scale = scale;
    },
  }));

export type StoreType = Instance<typeof Store>;

export interface StoreProps {
  key: string;
}
export function createStore({ key }: StoreProps) {
  return Store.create({
    _key: key,
  });
}

export default createStore;
