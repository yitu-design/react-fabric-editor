import { types, Instance, onSnapshot, getSnapshot } from 'mobx-state-tree';
import Handlers from '../canvas/handlers';
import { isEqual } from 'lodash-es';
import { validateKey } from '../utils/validate-key';
import { debounce } from 'lodash-es';
import { downloadFile } from '../utils/download';

interface ExportOptions {
  fileName?: string;
  // mimeType?: 'image/png' | 'image/jpeg';
  format?: 'png' | 'jpeg';
  quality?: number;
  multiplier?: number;
}

const updataFn = debounce((callback, objs) => {
  callback(objs);
}, 1000);

// 目前有的元素类型
const TYPES_MAP = {
  textbox: true,
  image: true,
  group: true,
  rect: true,
  figure: true,
};

export const Store = types
  .model('Store', {
    openedSidePanel: '',
    width: 666,
    height: 1000,
    scale: 1,
    scaleToFit: 1,
    unit: 'px',
    dpi: 72,
    bleedVisible: false,
    rulesVisible: false,
    custom: types.frozen(),
    fonts: types.array(types.frozen()),
    selectedElementsIds: types.array(types.string),
    randomUpdate: 1,
    handler: types.frozen<Handlers>(),
    objects: types.array(types.frozen()),
  })
  .views((self) => ({
    get history() {
      return self.handler?.historyHandlers;
    },
    get children() {
      this.updateObjects();
      return self.randomUpdate;
    },
    get selectedElements() {
      const updata = self.randomUpdate === 0 ? 1 : self.randomUpdate;
      return self.selectedElementsIds
        .map((t) => {
          for (const i of self.handler.canvas.getObjects()) if (i.id === t) return i;
        })
        .filter((e) => !!e);
    },
    get selectedShapes() {
      const t = [];
      for (const item of this.selectedElements) {
        if (item) {
          if (item.type !== 'group') {
            t.push(item);
          }
          if (item.type === 'group') {
            t.push(...item._objects);
          }
        }
      }

      return t;
    },
    get _hasCroppedImages() {
      return self.handler.canvas.getObjects().find((e) => 'image' === e.type && e._cropModeEnabled);
    },
    getElementById(id) {
      return self.handler.canvas.getObjects().find((item) => item.id === id);
    },
  }))
  /**
   * 公共功能
   */
  .actions((self) => ({
    /**
     * 内部处理的api
     */
    updateObjects() {
      if (self.handler) {
        const _objects = self.handler.canvas.getObjects().map((item) => {
          return item.toJSON(self.handler.propertiesToInclude);
        });
        self.objects.replace(_objects);
      }
    },
    setRandomUpdate(val) {
      self.randomUpdate = val;
    },
    setHandler(handler) {
      self.handler = handler;
    },
    /**
     * 对外公开的api
     */
    // 克隆元素
    duplicates() {
      if (self.handler) {
        self.handler.duplicate();
      }
    },
    // 选择的元素
    selectElements(ids) {
      const els = ids
        .map((id) => self.getElementById(id))
        .filter((e) => !!e)
        .map((e) => e.id);
      self.selectedElementsIds = els;
    },
    toggleBleed(t) {
      self.bleedVisible = null != t ? t : !self.bleedVisible;
    },
    // 打开标尺
    toggleRulers(t) {
      self.rulesVisible = null != t ? t : !self.rulesVisible;
    },
    // 打开左侧面板
    openSidePanel(t) {
      if (self.openedSidePanel !== t) {
        self.openedSidePanel = t;
      }
    },
    // 设置缩放值
    setScale(t) {
      self.handler.workareaHandlers.setZoomAuto(t);
      self.scale = t;
    },
    // 设置1比1
    _setScaleToFit(t) {
      self.scaleToFit = t;
    },
    // 修改尺寸
    setSize(width: number, height: number, useMagic?: boolean) {
      if (self.handler) {
        self.handler.workareaHandlers.setSize(width, height);
      }
    },
    // 成组
    groupElements(ids) {
      if (self.handler) {
        self.handler.groupHandlers.group();
      }
    },
    // 解组
    ungroupElements(ids) {
      if (self.handler) {
        self.handler.groupHandlers.unGroup();
      }
    },
    // 删除元素
    deleteElements() {
      if (self.handler) {
        self.handler.remove();
      }
    },
    // 监听画布的变化
    on(event: string, callback: (e) => void) {
      if ('change' === event) {
        let beforeObjects = getSnapshot(self.objects);

        return onSnapshot(self.objects, (objects) => {
          const afterObjects = objects;
          // 深度对比有数据不一样才去做变化
          if (!isEqual(beforeObjects, afterObjects)) {
            beforeObjects = afterObjects;
            // 保存的时候做下防抖
            // callback(afterObjects);
            updataFn(callback, afterObjects);
          }
        });
      }
    },
    // 导出base64
    async toDataURL(option: Required<ExportOptions>) {
      if (self.handler) {
        return self.handler.exportHandlers.toDataURL(option);
      }
    },
    // 导出blob（性能会好一点）
    async toBlob(option: Required<ExportOptions>) {
      if (self.handler) {
        return self.handler.exportHandlers.toBlob(option);
      }
    },
    // 保存为图片
    async saveAsImage({ fileName, ...exportProps }: ExportOptions = {}) {
      const format = exportProps.format || 'png';
      // 导出base64
      const base64 = await this.toDataURL(exportProps);

      // 下载到本地
      downloadFile(base64, fileName || 'yitu.' + format);

      // 通知保存之后的函数执行
      self.handler.event.emit('hookSaveAfter');
    },
    async waitLoading({ _skipTimeout = false } = {}) {},
    // 导出完整的画布数据
    toJSON() {
      if (self.handler) {
        return self.handler.exportHandlers.toJSON();
      }
    },
    // 导出精简版的画布数据
    exportJSON() {
      if (self.handler) {
        return self.handler.exportHandlers.exportJSON();
      }
    },
    /**
     * 加载数据
     * @param json 要载入的json数据
     * @param keepHistory 是否清除历史
     */
    loadJSON(json: any, keepHistory?: boolean, callback?: () => void) {
      if (self.handler) {
        // console.log('loadJSON ---> ', json, keepHistory, callback);
        self.handler.loadJSON(json, keepHistory, callback);
      }
    },
    /**
     * 清除画布
     * @param keepHistory 是否清除历史
     */
    clear({ keepHistory }: { keepHistory?: boolean } = {}) {},
    // 添加字体
    addFont() {},
    // 删除字体
    removeFont() {},
    // 加载字体
    loadFont() {},
  }))
  /**
   * 图层功能
   */
  .actions((self) => ({
    _forEachElementUp(ids, fn) {
      const n = ids.map((t) => ({ id: t, index: self.objects.findIndex((e) => e.id === t) }));
      n.sort((e, t) => t.index - e.index);
      for (const { index: i } of n) {
        if (-1 == i) continue;
        const n = i < self.objects.length - 1 && self.objects[i + 1];
        const r = ids.indexOf(null == n ? void 0 : n.id) >= 0;
        i === self.objects.length - 1 || r || fn(i);
      }
    },
    _forEachElementDown(ids, fn) {
      const n = ids.map((t) => ({ id: t, index: self.objects.findIndex((e) => e.id === t) }));
      n.sort((e, t) => e.index - t.index);
      for (const { index: i } of n) {
        if (-1 == i) continue;
        const n = i > 0 && self.objects[i - 1];
        const r = ids.indexOf(null == n ? void 0 : n.id) >= 0;
        1 === i || r || fn(i);
      }
      return !0;
    },
  }))
  .actions((self) => ({
    canMoveElementsUp(ids) {
      let o = !1;
      return (
        self._forEachElementUp(ids, () => {
          o = o || !0;
        }),
        o
      );
    },
    moveElementsUp(ids) {
      self._forEachElementUp(ids, (index) => {
        const activeObject = self.objects[index];
        self.objects.splice(index, 1);
        self.objects.splice(index + 1, 0, activeObject);
        // 画布层要去改变
        this.setElementZIndex(activeObject.id, index + 1);
      });
    },
    canMoveElementsTop(e) {
      return this.canMoveElementsUp(e);
    },
    moveElementsTop(t) {
      const o = [],
        n = [];
      self.objects.forEach((e) => {
        if (t.indexOf(e.id) >= 0) {
          // 要置顶的
          o.push(e);
          // 渲染层
          const layerList = self.handler.layerHandlers.getEffectiveLayers();
          this.setElementZIndex(e.id, layerList.length);
        } else {
          n.push(e);
        }
      }),
        self.objects.replace(n.concat(o));
    },
    canMoveElementsDown(ids) {
      let o = !1;
      return (
        self._forEachElementDown(ids, () => {
          o = o || !0;
        }),
        o
      );
    },
    moveElementsDown(ids) {
      self._forEachElementDown(ids, (index) => {
        const activeObject = self.objects[index];
        self.objects.splice(index, 1);
        self.objects.splice(index - 1, 0, activeObject);

        // 画布层要去改变
        this.setElementZIndex(activeObject.id, index - 1);
      });
    },
    canMoveElementsBottom(e) {
      return this.canMoveElementsDown(e);
    },
    moveElementsBottom(t) {
      const o = [],
        n = [];
      self.objects.forEach((e) => {
        if (t.indexOf(e.id) >= 0) {
          o.push(e);
          // 渲染层
          this.setElementZIndex(e.id, 1);
        } else {
          n.push(e);
        }
      }),
        self.objects.replace(o.concat(n));
    },
    setElementZIndex(id, index) {
      const currentObj = self.objects.find((e) => e.id === id);
      if (currentObj) {
        self.objects.remove(currentObj);
        self.objects.splice(index, 0, currentObj);

        const select = self.handler.canvas.getObjects().find((item) => item.id === id);
        self.handler.layerHandlers.updateLayerOrderByTargetIndex(index - 1, true, select);

        self.handler.debounceSave('layer');

        self.setRandomUpdate(Math.random());
      }
    },
  }))
  /**
   * 添加、设置功能
   */
  .actions((self) => ({
    // 添加元素
    async addElement(obj, { skipSelect = false, centered = false }) {
      if (self.handler) {
        try {
          // 先看有没有这个类型
          const fabricObject = TYPES_MAP[obj.type];
          if (!fabricObject) return void console.error('找不到对应的元素类型 ---> ' + obj.type);
          // 在创建这个数据（会默认加 name）
          const element = Object.assign({ name: `new_${obj.type}` }, obj);
          // 渲染层的选择
          const ele = await self.handler.addElement(element, { skipSelect, centered });
          // 数据层的选择
          ele && !skipSelect && self.selectElements([ele.id]);
          return ele;
        } catch (error) {
          console.error('添加元素错误 ---> ', error);
        }
      } else {
        console.warn('没有注册 handler');
      }
    },
    // 设置元素属性
    setElement(target, option) {
      if (self.handler) {
        self.handler.setElement(target, option);
      } else {
        console.warn('没有注册 handler');
      }
    },
    // 修改工作区颜色
    setWorkareaBg(color: string) {
      if (self.handler) {
        self.handler.workareaHandlers.setWorkareaBg(color);
      } else {
        console.warn('没有注册 handler');
      }
    },
  }))
  /**
   * 对齐功能
   */
  .actions((self) => ({
    left() {
      if (self.handler) {
        self.handler.alignHandlers.left();
        self.handler.debounceSave('align');
      }
    },
    right() {
      if (self.handler) {
        self.handler.alignHandlers.right();
        self.handler.debounceSave('align');
      }
    },
    ycenter() {
      if (self.handler) {
        self.handler.alignHandlers.ycenter();
        self.handler.debounceSave('align');
      }
    },
    top() {
      if (self.handler) {
        self.handler.alignHandlers.top();
        self.handler.debounceSave('align');
      }
    },
    xcenter() {
      if (self.handler) {
        self.handler.alignHandlers.xcenter();
        self.handler.debounceSave('align');
      }
    },
    bottom() {
      if (self.handler) {
        self.handler.alignHandlers.bottom();
        self.handler.debounceSave('align');
      }
    },
    xequation() {
      if (self.handler) {
        self.handler.alignHandlers.xequation();
        self.handler.debounceSave('align');
      }
    },
    yequation() {
      if (self.handler) {
        self.handler.alignHandlers.yequation();
        self.handler.debounceSave('align');
      }
    },
  }))
  /**
   * 解析功能
   */
  .actions((self) => ({
    // 解析psd
    insertPSD(files: File) {
      if (self.handler) {
        self.handler.psdHandlers.insertPSD(files, () => {
          console.log('解析psd');
        });
      } else {
        console.warn('没有注册 handler');
      }
    },
  }));

export type StoreType = Instance<typeof Store>;

export interface StoreProps {
  key?: string;
  showCredit?: boolean;
}
export function createStore(props?: StoreProps) {
  const _store = Store.create();
  validateKey(props?.key, props?.showCredit);
  return _store;
}
export default createStore;
