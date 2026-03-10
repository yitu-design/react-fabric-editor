import { FabricObject, util } from 'fabric';
import { DebouncedFunc, sortBy, throttle } from 'lodash-es';
import Base from './Base';
import { HandlersOptions } from '../interface';
// import { PROPERTIES_TO_INCLUDE } from '../constants';

/**
 * TODO：撤销重做有几个需要改进的点
 * 1）一次修改多个key，会添加多条记录
 * 2）快速修改一个key的值（比如update value）会保存多个记录
 * 3）在当前位置继续编辑，历史记录会添加到最后
 * 4）页面设置没有回滚
 * 5）历史记录保存最大值
 */

export type TransactionType =
  | 'add'
  | 'remove'
  | 'modified' // 好像取消了以下4种，统一叫 modified
  //   | 'moved'
  //   | 'scaled'
  //   | 'rotated'
  //   | 'skewed'
  | 'group'
  | 'ungroup'
  | 'paste'
  | 'bringForward'
  | 'bringToFront'
  | 'sendBackwards'
  | 'sendToBack'
  | 'redo'
  | 'undo'
  | 'layout'
  | 'update'
  | 'load'
  | 'lock'
  | 'unlock';

export interface TransactionEvent {
  json: string;
  type: TransactionType;
}

class HistoryHandler extends Base {
  private readonly MAX_HISTORY_SIZE = 30;
  private currentObjects: FabricObject[] = [];
  redos: TransactionEvent[];
  undos: TransactionEvent[];
  active: boolean = false;

  constructor(props: HandlersOptions) {
    super(props);
    this.initialize();
  }

  protected initialize() {
    this.redos = [];
    this.undos = [];
    this.currentObjects = [];
    this.active = false;
  }

  private sortObjects = (objects: FabricObject[]) => {
    return sortBy(
      objects.filter(obj => obj.id !== 'workarea'),
      obj => 0
    );
  };

  private normalizeObjects = (objects: FabricObject[]) => {
    return (objects || []).map((obj: any) => {
      if (!obj) return obj;
      if (obj.superType !== 'node' && obj.superType !== 'link') {
        return obj;
      }
      const shadow = obj.shadow ?? {};
      return {
        ...obj,
        opacity: 1,
        animating: false,
        animation: undefined,
        shadow: {
          ...shadow,
          blur: 0,
        },
        stroke: obj.originStroke ?? obj.stroke,
      };
    });
  };

  public setDefaultObjects = (objects: FabricObject[]) => {
    this.undos = [];
    this.redos = [];
    this.currentObjects = this.sortObjects(this.normalizeObjects(objects));
  };

  public save = (type: TransactionType) => {
    console.log('type ---> ', type);
    // canvasActions.transaction 是一个开关，来控制是否开启撤销/重做的
    // if (!this.handler.canvasActions.transaction) {
    //   return;
    // }
    try {
      const prevJson = JSON.stringify(this.currentObjects);

      this.redos = [];
      this.undos.push({ type, json: prevJson });
      if (this.undos.length > this.MAX_HISTORY_SIZE) {
        this.undos.shift();
      }
      // 如果是加载模板需要重制一下历史记录
      if (type === 'load') {
        this.initialize();
      }

      const objects = this.canvas.toJSON().objects;
      console.log('objects ---> HistoryHandler', objects);

      const normalized = this.normalizeObjects(objects);
      this.currentObjects = this.sortObjects(normalized);

      // 通知渲染（这里主要是通知撤销组件的状态）
      this.editor.emit('history:change', { target: null, action: `save:${type}` });
    } catch (error) {
      console.error(error);
    }
  };
  /**
   * Undo transaction
   */
  public undo: DebouncedFunc<() => void> = throttle(() => {
    const undo = this.undos.pop();
    if (!undo) {
      return;
    }
    try {
      this.redos.push({
        type: 'redo',
        json: JSON.stringify(this.currentObjects),
      });
      this.replay(undo);
    } catch (error) {
      console.error('[TransactionHandler] Undo failed:', error);
    }
  }, 100);

  /**
   * Redo transaction
   */
  public redo: DebouncedFunc<() => void> = throttle(() => {
    const redo = this.redos.pop();
    if (!redo) {
      return;
    }
    try {
      this.undos.push({
        type: 'undo',
        json: JSON.stringify(this.currentObjects),
      });
      this.replay(redo);
    } catch (error) {
      console.error('[TransactionHandler] Redo failed:', error);
    }
  }, 100);

  public replay = async (transaction: TransactionEvent) => {
    try {
      this.currentObjects = this.normalizeObjects(JSON.parse(transaction.json) as FabricObject[]);
      this.active = true;
      this.canvas.renderOnAddRemove = false;
      this.editor.objectsHandler.clear();
      this.canvas.discardActiveObject();

      const enlivenObjects = await util.enlivenObjects<FabricObject>(this.currentObjects);
      enlivenObjects.forEach(obj => {
        this.canvas.add(obj);
      });

      this.active = false;
      this.canvas.renderOnAddRemove = true;
      this.canvas.renderAll();

      this.editor.objectsHandler.updateContextObjects();
      this.editor.emit('history:change', { target: null, action: 'replay' });
    } catch (error) {
      console.error('[TransactionHandler] Replay failed:', error);
      this.active = false;
    }
  };

  public canUndo = () => this.undos.length > 0;
  public canRedo = () => this.redos.length > 0;
}

export default HistoryHandler;
