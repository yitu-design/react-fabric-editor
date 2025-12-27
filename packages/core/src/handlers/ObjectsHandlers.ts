/**
 * 对象处理 主要对画布上的对象进行处理
 */
import Base from './Base';
import { Textbox, util } from 'fabric';
import { nanoid } from 'nanoid';
class ObjectsHandlers extends Base {
  // 添加元素
  public add() {
    const textValue = 'fabric.js sandbox';
    const text = new Textbox(textValue, {
      id: nanoid(),
      originX: 'left',
      originY: 'top',
      left: 0,
      top: 0,
      textAlign: 'left',
      styles: util.stylesFromArray(
        [
          {
            style: {
              fontWeight: 'bold',
              fontSize: 64,
            },
            start: 0,
            end: 9,
          },
        ],
        textValue
      ),
    });
    this.canvas.add(text);
  }

  // 清空所有元素
  public clear() {
    this.canvas.getObjects().forEach(object => {
      if (object.id !== 'workarea') {
        this.canvas.remove(object);
      }
    });
    this.canvas.renderAll();
  }
}

export default ObjectsHandlers;
