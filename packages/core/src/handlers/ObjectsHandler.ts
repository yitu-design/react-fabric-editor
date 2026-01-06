/**
 * 对象处理 主要对画布上的对象进行处理
 */
import Base from './Base';
import { Textbox, util } from 'fabric';
import { nanoid } from 'nanoid';
import { isArray } from 'lodash-es';
import { FabricObject } from 'fabric/dist/fabric';

class ObjectsHandler extends Base {
  // TODO：临时方法添加元素
  public add() {
    const textValue = 'fabric.js sandbox';
    const text = new Textbox(textValue, {
      id: nanoid(6),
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

  // 删除当前元素
  public remove = (id?: string) => {
    let refObject = this.canvas.getActiveObjects();

    if (id) {
      refObject = this.findOneById(id);
    }

    if (isArray(refObject)) {
      refObject.forEach(obj => {
        this.canvas.remove(obj);
      });
    } else {
      this.canvas.remove(refObject);
    }

    this.canvas.discardActiveObject();
    this.canvas.renderAll();
    // this.editor.history.save();
    // this.updateContextObjects();
  };

  public findByIdInObjecs = (id: string, objects: FabricObject[]): any => {
    let item = null;

    for (const object of objects) {
      if (object.id === id) {
        item = object;
        break;
      }
      if (object.type === 'group') {
        // @ts-ignore
        const itemInGroup = this.findByIdInObjecs(id, object._objects);
        if (itemInGroup) {
          item = itemInGroup;
          break;
        }
      }
    }
    return item;
  };

  public findById = (id: string) => {
    const objects = this.canvas.getObjects();
    const object = this.findByIdInObjecs(id, objects);
    return [object];
  };

  public findOneById = (id: string) => {
    const objects = this.findById(id);
    return objects[0];
  };
}

export default ObjectsHandler;
