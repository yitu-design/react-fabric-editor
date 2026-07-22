import type { HandlersOptions } from '../common';

import { FabricObject, Gradient, util } from 'fabric';
import { DebouncedFunc, throttle, debounce } from 'lodash-es';
import Base from './Base';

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
  | 'modified'
  | 'group'
  | 'ungroup'
  | 'paste'
  | 'bringForward'
  | 'bringToFront'
  | 'sendBackwards'
  | 'sendToBack'
  | 'redo'
  | 'undo'
  | 'update' //
  | 'lock'
  | 'unlock';

export interface HistoryProps {
  type: TransactionType;
  json: any;
  backgroundColor?: any; // workarea 背景色
  index?: number;
}

/** 可序列化的画布历史栈快照（切页时按 pageId 缓存，切回后还原） */
export interface HistoryStacksSnapshot {
  undos: HistoryProps[];
  redos: HistoryProps[];
  current: any[];
  currentBgColor: any;
}

class HistoryHandler extends Base {
  private current: FabricObject[] = [];
  private currentBgColor: any = '';
  private redos: HistoryProps[];
  private undos: HistoryProps[];
  // private histories: HistoryProps[];
  // public historyIndex: number = -1;
  // public maxHistoryNumber: number = 30;
  public active: boolean = false;

  constructor(props: HandlersOptions) {
    super(props);
    this.init();
  }

  /**
   * 以当前画布为基线重置历史栈（切页 / loadJSON / 空白创建后应调用）。
   * 必须 emitStatus，否则工具栏撤销/重做按钮会停在旧的 hasUndo/hasRedo。
   */
  init() {
    const canvasJSON = this.canvas.toJSON();
    this.current = canvasJSON.objects;
    this.currentBgColor = this.editor.workareaHandler?.workarea?.fill || '';
    this.redos = [];
    this.undos = [];
    this.emitStatus();
  }

  getStatus = () => {
    return {
      hasUndo: this.undos.length >= 1,
      hasRedo: this.redos.length > 0,
      undos: this.undos,
      redos: this.redos,
      state: this.current,
    };
  };

  /**
   * 导出当前画布历史栈（浅拷贝数组；条目为 JSON，可再 deepClone 后按页缓存）。
   * 切页前调用，切回目标页并 history.init 后用 importStacks 还原。
   */
  exportStacks = (): HistoryStacksSnapshot => {
    return {
      undos: this.undos.slice(),
      redos: this.redos.slice(),
      current: this.current,
      currentBgColor: this.currentBgColor,
    };
  };

  /**
   * 还原画布历史栈。调用方须保证画布内容已与 snapshot.current 对齐（通常先 switchScene + init）。
   */
  importStacks = (snapshot: HistoryStacksSnapshot) => {
    this.undos = snapshot.undos.slice();
    this.redos = snapshot.redos.slice();
    this.current = snapshot.current;
    this.currentBgColor = snapshot.currentBgColor;
    this.emitStatus();
  };

  save = (type: TransactionType) => {
    try {
      if (this.current) {
        const json = this.current;
        const backgroundColor = this.currentBgColor;
        this.undos.push({
          type: type,
          json,
          backgroundColor,
        });
        const canvasJSON = this.canvas.toJSON();
        this.current = canvasJSON.objects;
        this.currentBgColor = this.editor.workareaHandler?.workarea?.fill || '';
        // 保存的时候顺便更新上下文
        this.editor.objectsHandler.updateContextObjects();
      }
    } catch (err) {
      console.log(err);
    }
    this.emitStatus();
  };

  saveDebounced = debounce(this.save, 1000);

  /**
   * Undo transaction
   */
  undo: DebouncedFunc<() => void> = throttle(() => {
    if (this.undos.length >= 1) {
      const undo = this.undos.pop();
      if (!undo) {
        return;
      }
      this.redos.push({
        type: 'redo',
        json: this.current,
        backgroundColor: this.currentBgColor,
      });
      this.restore(undo);
    }
  }, 100);

  /**
   * Redo transaction
   */
  redo: DebouncedFunc<() => void> = throttle(() => {
    const redo = this.redos.pop();
    if (!redo) {
      return;
    }
    this.undos.push({
      type: 'undo',
      json: this.current,
      backgroundColor: this.currentBgColor,
    });
    this.restore(redo);
  }, 100);

  private restore = async (transaction: any) => {
    if (!this.active) {
      this.editor.objectsHandler.clear();
      this.canvas.discardActiveObject();
      const objects = transaction.json;
      this.current = objects;
      this.active = true;
      const enlivenObjects = await util.enlivenObjects<FabricObject>(objects);

      // 从历史记录中找到 workarea 的数据，用于恢复 workarea 的尺寸
      const workareaData = objects.find((obj: any) => obj.id === 'workarea');

      enlivenObjects.forEach(enlivenObject => {
        if (enlivenObject.id !== 'workarea') {
          // workarea 不重新 add（画布上始终只保留初始化时创建的那个 workarea 实例）
          // 原因：workarea 被 this.editor.workareaHandler.workarea 持有引用，
          // 如果 add 一个新的，旧引用不会更新，会导致 clipPath、setCenterFromObject 等全部失效
          this.canvas.add(enlivenObject);
        }
      });

      // 恢复 workarea 的尺寸属性（width/height 等），而非替换 workarea 实例
      if (workareaData) {
        const workarea = this.editor.workareaHandler.workarea;
        workarea.set({
          width: workareaData.width,
          height: workareaData.height,
          left: workareaData.left || 0,
          top: workareaData.top || 0,
        });
        workarea.setCoords();
      }

      // 恢复背景色
      if (transaction.backgroundColor !== undefined) {
        this.currentBgColor = transaction.backgroundColor;
        const color = transaction.backgroundColor;
        if (typeof color === 'object') {
          this.editor.workareaHandler.workarea.set('fill', new Gradient(color));
        } else {
          this.editor.workareaHandler.workarea.set('fill', color);
        }
      }

      // 重新适配画布（会归一化 workarea 坐标 + 居中 + 更新 clipPath）
      this.editor.workareaHandler.auto();

      // 通知 UI 层 workarea 尺寸变化
      this.editor.emit('workarea:changed', {
        target: this.editor.workareaHandler.workarea,
        action: 'workarea:resize',
      });

      this.emitStatus();
      this.active = false;

      this.editor.objectsHandler.updateContextObjects();
    }
  };

  reset = () => {
    this.redos = [];
    this.undos = [];
    this.emitStatus();
  };

  emitStatus = () => {
    this.editor.emit('history:changed', {
      hasUndo: this.undos.length >= 1,
      hasRedo: this.redos.length > 0,
      backgroundColor: this.currentBgColor,
    });
  };

  get status() {
    return {
      undos: this.undos,
      redos: this.redos,
      state: this.current,
    };
  }
}

export default HistoryHandler;
