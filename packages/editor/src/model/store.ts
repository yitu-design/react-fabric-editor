import { types, Instance, cast } from 'mobx-state-tree';
import { Editor } from '@ydesign/core';

// 基础属性，所有元素都有
export interface BaseElement {
  id: string;
  type: string;
  locked?: boolean;
  [key: string]: any; // 允许额外属性
}

// 定义每个元素的类型
export type ElementType =
  | (BaseElement & {
      type: 'textbox';
      text: string;
    })
  | (BaseElement & {
      type: 'image';
      src: string;
    })
  | (BaseElement & {
      type: 'group';
      objects: ElementsArray;
    })
  | BaseElement; // 兜底：未知类型

export type ElementsArray = ElementType[];

export const forEveryChild = (e: any, callback: (e: ElementType) => boolean | void) => {
  if (e.objects) {
    for (const r of e.objects) {
      if (callback(r) === true) {
        break;
      }
      forEveryChild(r, callback);
    }
  }
};

/**
 * 三个对象要搞清楚关系
 *  1. selectedElementsIds: 选中的元素id数组
 *  2. selectedElements: 具体的元素
 *  3. selectElements: 设置 ids 的
 */
export const Store = types
  .model('Store', {
    width: 1080,
    height: 1080,
    scale: 1,
    scaleToFit: 1,
    unit: 'px',
    dpi: 72,
    openedSidePanel: '',
    selectedElementsIds: types.array(types.string),
    editor: types.frozen<Editor | null>(null),
    custom: types.frozen(),
    _key: '',
  })
  .views(self => ({
    get selectedElements() {
      return self.selectedElementsIds.map(id => self.editor?.objectsHandler.findOneById(id));
    },
    get _hasCroppedImages() {
      return false;
    },
  }))
  .views(self => ({
    get selectedShapes() {
      const t: ElementType[] = [];
      forEveryChild({ objects: self.selectedElements }, e => {
        'group' !== e.type && t.push(e);
      });
      return t;
    },
  }))
  .actions(self => ({
    setEditor(editor: Editor) {
      self.editor = editor;
    },
  }))
  .actions(self => ({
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
  }))
  .actions(self => ({
    setScale(scale: number) {
      self.scale = scale;
    },
    clone() {
      self.editor?.objectsHandler.clone();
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
