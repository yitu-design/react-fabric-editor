import { types, Instance } from 'mobx-state-tree';
import { Editor } from '@ydesign/core';

export const Store = types
  .model('Store', {
    editor: types.frozen<Editor | null>(null),
    _key: '',
  })
  .actions(self => ({
    setEditor(editor: Editor) {
      self.editor = editor;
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
