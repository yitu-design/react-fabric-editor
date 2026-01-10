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
 *  2. selectedElements: 会根据ids返回元素实例
 *  3. selectElements: 设置 ids 的
 *  4. selectedShapes:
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
    _updateTrigger: 0, // 用于强制触发更新（通过事件驱动）
  })
  .views(self => ({
    get selectedElements(): ElementType[] {
      // 依赖 _updateTrigger 来强制重新计算
      const _trigger = self._updateTrigger;
      console.log('selectedElementsIds 有变化', _trigger);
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
    _setEditor(editor: Editor) {
      self.editor = editor;
    },
    // 私有 action：触发更新
    _triggerUpdate() {
      self._updateTrigger = self._updateTrigger + 1;
    },
    /**
     * 遍历元素并检查层级信息
     * @param ids 元素 ID 数组
     * @param callback 回调函数
     */
    _forEachElementUp(ids: Array<string>, callback: Function) {
      if (!self.editor) return;
      const children = self.editor.layerHandler.getEffectiveLayers();
      // @ts-ignore
      const o = ids.map(t => ({ id: t, index: children.findIndex(e => e.id === t) }));
      o.sort((e, t) => t.index - e.index);
      console.log('o ---> ', o);
      for (const { index: i } of o) {
        if (-1 == i) {
          continue;
        }
        console.log('i ===> ', i);
        console.log('children.length', children.length);
        const x = i < children.length - 1 && children[i + 1];
        console.log(x);
      }
      // callback();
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
    // forceUpdate() {
    //   // 强制触发 computed 重新计算
    //   // 注意：推荐使用事件系统 editor.emit('object:modified') 来自动触发更新
    //   self._triggerUpdate();
    // },
    // 订阅 editor 事件
    setupEditorListeners() {
      if (!self.editor) return;
      self.editor.on('object:modified', (event: any) => {
        console.log('对象属性变化:', event);
        // 通过 action 触发更新
        self._triggerUpdate();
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
    // 添加元素
    addElement() {},
    // 可否往上移
    canMoveElementsUp(ids: Array<string>) {
      let n = false;
      console.log('ids', ids);

      self._forEachElementUp(ids, () => {
        console.log('改变');
      });
      // const currentLayer = self.editor?.layerHandler.getLayerIndex();
      // const objects = self.editor?.layerHandler.getEffectiveLayers();
      // return currentLayer === objects?.length;
      return n;
    },
    // 往上移动
    moveElementsUp(ids: Array<string>) {
      ids.map(id => {
        self.editor?.layerHandler.bringForward(id);
      });

      // 更新状态
      self._triggerUpdate();
    },
    // 可否到最上面
    canMoveElementsTop() {},
    // 到最上面
    moveElementsTop() {},
    // 可否往下
    canMoveElementsDown() {},
    // 往下
    moveElementsDown() {},
    // 可否到最底部
    canMoveElementsBottom() {},
    // 到最底部
    moveElementsBottom() {},
    // 指定元素层级
    setElementZIndex() {},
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
