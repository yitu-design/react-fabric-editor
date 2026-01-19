/**
 * 对象处理 主要对画布上的对象进行处理
 */
import Base from './Base';
import { Textbox, util, FabricObject, ActiveSelection, Group, Point } from 'fabric';
import { nanoid } from 'nanoid';
import { isArray } from 'lodash-es';

export type ILayerOptions = FabricObject | Group | ActiveSelection;

class ObjectsHandler extends Base {
  public clipboard: any;
  public isCut: any;
  public copyStyleClipboard: any;

  /**
   * TODO：临时方法添加元素
   * 生成随机颜色
   * @returns 十六进制颜色值，如 '#FF5733'
   */
  private getRandomColor(): string {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
      color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
  }

  // TODO：临时方法添加元素
  public add() {
    const textValue = 'fabric.js sandbox';
    const text = new Textbox(textValue, {
      id: nanoid(6),
      name: Math.random().toString(36).substring(2, 15), // 随便给个名字
      originX: 'left',
      originY: 'top',
      left: 0,
      top: 0,
      textAlign: 'left',
      fill: this.getRandomColor(), // 使用随机颜色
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

  /**
   *
   * @param options object properties to be updated
   * @param id if provided, will update the update by id
   */
  public update = (options: Partial<ILayerOptions>, id?: string) => {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.findOneById(id);
    }
    const canvas = this.canvas;
    if (refObject) {
      // 使用 instanceof 进行类型守卫
      if (refObject instanceof ActiveSelection) {
        // 对于多选对象，需要更新每个子对象的属性
        const objects = refObject.getObjects();
        objects.forEach(obj => {
          for (const property in options) {
            const key = property as keyof FabricObject;
            const value = options[key];
            if (value !== undefined) {
              obj.set(key, value);
            }
          }
        });
        // 同时更新 ActiveSelection 本身的某些属性
        for (const property in options) {
          const key = property as keyof FabricObject;
          const value = options[key];
          // 只有某些属性适用于 ActiveSelection 本身
          if (value !== undefined && (key === 'opacity' || key === 'visible')) {
            refObject.set(key, value);
          }
        }
      } else {
        // 单个对象，直接更新属性
        for (const property in options) {
          const key = property as keyof FabricObject;
          const value = options[key];
          if (value !== undefined) {
            refObject.set(key, value);
          }
        }
      }
      canvas.requestRenderAll();
      refObject.setCoords();

      // 发送对象修改事件
      this.editor.emit('object:modified', { target: refObject, action: 'update' });
    }
  };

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
    this.updateContextObjects();
  };

  public clone = () => {
    if (this.canvas) {
      const activeObject = this.canvas.getActiveObject();
      if (activeObject) {
        this.duplicate(activeObject, duplicates => {
          this.canvas.discardActiveObject(); // 先取消原选区
          const selection = new ActiveSelection(duplicates, {
            canvas: this.canvas,
          }) as FabricObject;
          this.canvas.setActiveObject(selection);
          this.canvas.requestRenderAll();
        });
      }
    }
  };

  private duplicate(object: FabricObject, callback: (clones: FabricObject[]) => void) {
    // 这里需要注意，多选的元素也是 ActiveSelection
    if (object instanceof ActiveSelection) {
      console.log('复制的是多选');
      const objects: FabricObject[] = object.getObjects();
      const matrix = object.calcTransformMatrix();
      const duplicates: FabricObject[] = [];
      let completed = 0;

      for (let i = 0; i < objects.length; i++) {
        const obj = objects[i];
        // 将相对坐标转换为绝对坐标
        const point = new Point(obj.left!, obj.top!).transform(matrix);

        obj.clone(['keyValues', 'src']).then(clone => {
          clone.clipPath = undefined;
          clone.id = nanoid(6);
          clone.set({
            left: point.x + 10,
            top: point.y + 10,
          });
          this.canvas.add(clone);
          duplicates.push(clone);
          completed++;

          if (completed === objects.length) {
            callback(duplicates);
          }
        });
      }
    } else if (object instanceof Group) {
      console.log('复制的是组');
      object.clone(['keyValues', 'src']).then(clone => {
        clone.id = nanoid(6);
        clone.set({
          left: clone.left! + 10,
          top: clone.top! + 10,
        });
        this.canvas.add(clone);
        callback([clone]);
      });
    } else {
      console.log('复制单个元素');
      object.clone(['keyValues', 'src']).then(clone => {
        clone.clipPath = undefined;
        clone.id = nanoid(6);
        clone.set({
          left: clone.left! + 10,
          top: clone.top! + 10,
        });
        this.canvas.add(clone);
        callback([clone]);
      });
    }
  }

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

  public removeById = (id: string) => {
    this.canvas.getObjects().forEach(o => {
      if (o.id === id) {
        this.canvas.remove(o);
        // this.editor.history.save()
        this.updateContextObjects();
      }
    });
    this.canvas.requestRenderAll();
  };

  public updateContextObjects = () => {
    const objects = this.canvas.getObjects();
    // const filteredObjects = objects.filter(o => o.id !== 'workarea');
    // console.log('updateContextObjects ---> ', objects);
    this.state.setObjects(objects);
  };
}

export default ObjectsHandler;
