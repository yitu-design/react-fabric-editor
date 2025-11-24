import { types, Instance } from 'mobx-state-tree';
import { Editor } from '@ydesign/core';

// 定义每个元素的类型
type ElementUnion =
  | {
      type: 'textbox';
      text: string;
      id: string;
    }
  | {
      type: 'image';
      src: string;
      id: string;
    };
type UnknownElementType = {
  type: string;
  [key: string]: any;
};
export type ElementType = ElementUnion | UnknownElementType;
export type ElementsArray = ElementType[];

export const Store = types
  .model('Store', {
    width: 1080,
    height: 1080,
    scale: 1,
    scaleToFit: 1,
    unit: 'px',
    dpi: 72,
    openedSidePanel: '',
    // selectedElementsIds: types.array(types.string), // 不设置id了
    selectedElements: types.array(types.frozen()),
    custom: types.frozen(),
    editor: types.frozen<Editor | null>(null),
    _key: '',
  })
  .views(() => ({
    // get selectedElements(): ElementsArray {
    //   // console.log(self);
    //   return [];
    // },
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
    selectElements(elements: any) {
      self.selectedElements = elements;
    },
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
