/**
 * 对象处理 主要对画布上的对象进行处理
 * 1. 添加对象
 * 2. 删除对象
 * 3. 修改对象
 * 4. 获取对象
 * 5. 设置对象
 * 6. 获取对象列表
 * 7. 设置对象列表
 * 8. 获取对象列表
 * 9. 设置对象列表
 * 10. 获取对象列表
 */
import Base from './Base';
import { Textbox, util } from 'fabric';
import { nanoid } from 'nanoid';
class ObjectsHandlers extends Base {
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
}

export default ObjectsHandlers;
