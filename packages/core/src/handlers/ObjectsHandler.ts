/**
 * 对象处理 主要对画布上的对象进行处理
 */
import Base from './Base';
import { Textbox, FabricObject, ActiveSelection, Group, Point, FabricImage } from 'fabric';
import { nanoid } from 'nanoid';
import { isArray } from 'lodash-es';

export type ILayerOptions = FabricObject | Group | ActiveSelection;

class ObjectsHandler extends Base {
  public clipboard: any;
  public isCut: any;
  public copyStyleClipboard: any;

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

  add(obj: any, centered = true, loaded = false, group = false, transaction = true) {
    const newOption = obj;

    // image 是异步加载，内部自行处理 canvas.add
    if (obj.type === 'image') {
      this.addImage(newOption, centered, loaded);
    } else if (obj.type === 'textbox') {
      const createdObj = this.addText(newOption, centered, loaded);
      this.canvas.add(createdObj);
    }

    if (!this.editor.historyHandler.active && !loaded && transaction) {
      this.editor.historyHandler.save('add');
    }
  }

  addText(obj: any, centered = true, loaded = false) {
    const { text, type, ...otherOption } = obj;
    const textEle = new Textbox(text, {
      id: nanoid(6),
      name: Math.random().toString(36).substring(2, 15), // 随便给个名字
      ...otherOption,
    });
    return textEle;
  }

  addImage(obj: any, centered = true, loaded = false) {
    const image = new Image();
    const { src, ...otherOption } = obj;
    const createImage = (img: HTMLImageElement) => {
      const createdObj = new FabricImage(img, {
        src,
        ...otherOption,
      });
      createdObj.id = nanoid(6);
      createdObj.name = Math.random().toString(36).substring(2, 15); // 随便给个名字

      const workarea = this.editor.workareaHandler.getWorkarea();
      if (workarea) {
        // 计算合适的缩放比例，取宽高中较小的比例，最大占 workarea 的 80%
        const maxRatio = 0.8;
        const scaleX = (workarea.width * maxRatio) / createdObj.width;
        const scaleY = (workarea.height * maxRatio) / createdObj.height;
        const scale = Math.min(scaleX, scaleY, 1); // 不超过原始大小
        createdObj.scale(scale);

        // 居中到 workarea
        createdObj.set({
          left: workarea.left + (workarea.width - createdObj.getScaledWidth()) / 2,
          top: workarea.top + (workarea.height - createdObj.getScaledHeight()) / 2,
        });
      }
      this.canvas.add(createdObj);
    };
    if (src) {
      image.onload = () => {
        createImage(image);
      };
      image.src = src;
      return;
    }
  }

  /**
   *
   * @param options object properties to be updated
   * @param id if provided, will update the update by id
   */
  update = (options: Partial<ILayerOptions>, id?: string) => {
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
  clear() {
    this.canvas.getObjects().forEach(object => {
      if (object.id !== 'workarea') {
        this.canvas.remove(object);
      }
    });
    this.canvas.renderAll();
  }

  // 删除当前元素
  remove = (id?: string) => {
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

  clone = () => {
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

  findByIdInObjecs = (id: string, objects: FabricObject[]): any => {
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

  findById = (id: string) => {
    const objects = this.canvas.getObjects();
    const object = this.findByIdInObjecs(id, objects);
    return [object];
  };

  findOneById = (id: string) => {
    const objects = this.findById(id);
    return objects[0];
  };

  removeById = (id: string) => {
    this.canvas.getObjects().forEach(o => {
      if (o.id === id) {
        this.canvas.remove(o);
        // this.editor.history.save()
        this.updateContextObjects();
      }
    });
    this.canvas.requestRenderAll();
  };

  updateContextObjects = () => {
    const objects = this.canvas.getObjects();
    // const filteredObjects = objects.filter(o => o.id !== 'workarea');
    // console.log('updateContextObjects ---> ', objects);
    this.state.setObjects(objects);
  };
}

export default ObjectsHandler;
