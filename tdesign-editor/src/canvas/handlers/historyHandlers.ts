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
    const canvasJson = JSON.parse(transaction.json);
    this.state = transaction.json;
    // const workspaceHistory = canvasJson.objects?.find((item) => item.id === 'workarea');
    // workspaceHistory && (workspaceHistory.evented = false);
    this.handlers.canvas.discardActiveObject();
    this.handlers.canvas.clear();

    this.handlers.canvas.loadFromJSON(canvasJson, () => {
      this.handlers.canvas.requestRenderAll();

      this.handlers.event.emit(SelectEvent.UPDATE, Math.random());
    });
  }
}

export default HistoryHandlers;
