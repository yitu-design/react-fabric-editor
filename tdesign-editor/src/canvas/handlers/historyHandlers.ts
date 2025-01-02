import Handlers from './handlers';
import { SelectEvent } from '../utils/types';

export type TransactionType =
  | 'start'
  | 'add_element'
  | 'change'
  | 'remove'
  | 'duplicate'
  | 'lock'
  | 'unlock'
  | 'modified'
  | 'group'
  | 'ungroup'
  | 'layer'
  | 'align'
  | 'page'
  | 'redo'
  | 'undo';

export interface TransactionProps {
  json: string;
  type: TransactionType;
}

class HistoryHandlers {
  redos: TransactionProps[];
  undos: TransactionProps[];
  private state: string;
  constructor(private handlers: Handlers) {
    this._init();
  }

  /**
   * 初始化所有数据
   */
  private _init() {
    this.redos = [];
    this.undos = [];
    this.state = '';
  }

  /**
   * 保存记录
   */
  save(type: TransactionType) {
    const canvasJson = this.handlers.canvas.toJSON(this.handlers.propertiesToInclude);
    const json = JSON.stringify(canvasJson);

    if (type === 'start') {
      this._init();
    }

    if (this.state) {
      this.undos.push({
        type,
        json: this.state,
      });
    }

    this.state = json;

    return canvasJson;
  }

  /**
   * 判断是否有undo操作
   * @returns boolean
   */
  hasUndo() {
    return this.undos.length > 0;
  }

  /**
   * 判断是否有redo操作
   * @returns boolean
   */
  hasRedo() {
    return this.redos.length > 0;
  }

  /**
   * 撤销
   */
  undo() {
    const undoValue = this.undos.pop();
    if (!undoValue) {
      return;
    }

    this.redos.push({
      type: 'redo',
      json: this.state,
    });

    this.replay(undoValue);
  }

  /**
   * 重做
   */
  redo() {
    const redoValue = this.redos.pop();
    if (!redoValue) {
      return;
    }

    this.undos.push({
      type: 'undo',
      json: this.state,
    });

    this.replay(redoValue);
  }

  /**
   * undo/redo时候的画布重绘函数
   * @ignore
   * @param transaction - 重绘时候的数据
   */
  replay(transaction: TransactionProps) {
    const { canvas } = this.handlers;
    const canvasJson = JSON.parse(transaction.json);
    this.state = transaction.json;
    // 需要把历史记录中的 workarea 的 evented 属性设置为 false，否则会导致历史记录恢复后，鼠标悬浮 workarea 出现可操作的样式
    const workarea = canvasJson.objects?.find((item) => item.id === 'workarea');
    workarea && (workarea.evented = false);
    canvas.discardActiveObject();
    canvas.clear(); // 清除画布（包括workarea）

    // console.log('canvasJson ---> ', canvasJson);
    // 第一种方式
    fabric.util.enlivenObjects(
      canvasJson.objects,
      (enlivenObjects) => {
        // console.log('enlivenObjects', enlivenObjects);
        enlivenObjects.forEach((obj) => {
          const targetIndex = canvas.getObjects().length;
          canvas.insertAt(obj, targetIndex, false);
        });

        canvas.renderAll();
        this.handlers.event.emit(SelectEvent.UPDATE, Math.random());
      },
      null,
    );

    // 第二种方式
    // this.handlers.canvas.loadFromJSON(canvasJson, () => {
    //   this.handlers.canvas.renderAll();
    //   this.handlers.event.emit(SelectEvent.UPDATE, Math.random());
    // });
  }
}

export default HistoryHandlers;
