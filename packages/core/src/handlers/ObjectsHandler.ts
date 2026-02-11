/**
 * 对象处理 主要对画布上的对象进行处理
 */
import { FabricObject, ActiveSelection, Group, Point, Textbox, Gradient } from 'fabric';
import { nanoid } from 'nanoid';
import { isArray } from 'lodash-es';

import Base from './Base';
import { ILayerOptions, ILayer, ShadowOptions } from '../interface';
import ObjectImporter from '../utils/object-importer';
import { saveOne } from '../utils';
import { setObjectShadow } from '../utils/fabric';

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

  async add(item: Partial<ILayer>, centered = true, loaded = false, group = false, transaction = true) {
    const { canvas } = this;
    const options = this.editor.workareaHandler.options;
    const objectImporter = new ObjectImporter(this.editor);
    const refItem = item as unknown as ILayer;

    const object: FabricObject = await objectImporter.import(refItem, options);

    canvas.add(object);
    // canvas.centerObject(object);
    canvas.setActiveObject(object);

    this.updateContextObjects();

    // 保存
    if (!this.editor.historyHandler.active && !loaded && transaction) {
      this.editor.historyHandler.save('add');
    }
  }

  /**
   * 单独设置字体的样式（因为文字有局部样式）
   * @param options
   * @param id
   */
  setTextStyle(options: Partial<Textbox>, id?: string) {
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.findOneById(id);
    }
    const canvas = this.canvas;
    if (refObject) {
      for (const property in options) {
        const key = property as keyof Textbox;
        // 多选不能会局部修改
        if (refObject instanceof ActiveSelection) {
          refObject._objects.forEach(item => {
            if (item instanceof Textbox) {
              if (typeof options[key] === 'object') {
                item.set(key, new Gradient(options[key] as any));
              } else {
                item.set(key, options[key]);
              }
              item.setCoords();
            }
          });
        } else {
          const textboxEle = refObject as Textbox;
          const { selectionStart, selectionEnd } = textboxEle;
          // 渐变色
          if (typeof options[key] === 'object') {
            const gradient = new Gradient(options[key] as any);
            // splitByGrapheme 和 textAlign 不能局部修改的
            if (selectionStart !== selectionEnd && key !== 'textAlign' && key !== 'splitByGrapheme') {
              textboxEle.setSelectionStyles({ [key]: gradient }, selectionStart, selectionEnd);
            } else {
              textboxEle.set(key, gradient);
            }
          } else {
            if (selectionStart !== selectionEnd && key !== 'textAlign' && key !== 'splitByGrapheme') {
              textboxEle.setSelectionStyles({ [key]: options[key] }, selectionStart, selectionEnd);
            } else {
              textboxEle.set(key, options[key]);
            }
          }
          textboxEle.setCoords();
        }
      }
      canvas.requestRenderAll();
      saveOne(this.editor.historyHandler, 'update');
    }
  }

  /**
   *
   * 公共的属性设置（可以设置大部分属性）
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

      // 不能直接去save，一定要节流执行
      saveOne(this.editor.historyHandler, 'update');
    }
  };

  // 清空所有元素
  clear() {
    this.canvas.getObjects().forEach(object => {
      if (object.id !== 'workarea') {
        this.canvas.remove(object);
      }
    });
    // 把工作区默认设置为白色
    this.editor.workareaHandler.workarea.set({ fill: '#fff' });
    this.canvas.renderAll();
  }

  /**
   * Remove active object
   */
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
    if (!this.editor.historyHandler.active) {
      this.editor.historyHandler.save('remove');
    }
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

  /**
   * Set object shadow
   * @param options ShadowOptions
   */
  public setShadow = (options: ShadowOptions) => {
    const activeObject = this.canvas.getActiveObject();
    if (activeObject instanceof Group) {
      console.log('多选', activeObject);
      activeObject._objects.forEach(object => {
        setObjectShadow(object, options);
      });
    } else {
      console.log('单选', activeObject);
      setObjectShadow(activeObject, options);
    }
    this.canvas.requestRenderAll();
    // this.editor.history.save();
  };

  /**
   * Group selected objects
   */
  public group = () => {
    const activeSelection = this.canvas.getActiveObject() as ActiveSelection;
    console.log('group activeSelection ---> ', activeSelection.type);
    if (!activeSelection) {
      return;
    }
    if (activeSelection.type !== 'activeselection') {
      return;
    }
    // const objects = activeSelection.getObjects();
    console.log('123123 ---');
    const objects = activeSelection.removeAll();
    console.log('objects ---> ', objects);
    // 创建新 Group
    const group = new Group(objects, {
      // 可选：保留位置
      left: activeSelection.left,
      top: activeSelection.top,
      subTargetCheck: true,
      // interactive: true,
    });
    group.id = nanoid(6);
    group.name = 'group_' + group.id;
    this.canvas.add(group);
    this.canvas.setActiveObject(group);
    this.canvas.requestRenderAll();
    // this.editor.history.save();

    this.updateContextObjects();
  };

  public ungroup = () => {
    // const frame = this.editor.frame.frame;
    // const activeObject = this.canvas.getActiveObject() as ActiveSelection;
    // if (!activeObject) {
    //   return;
    // }
    // if (activeObject.type !== LayerType.GROUP.toLowerCase()) {
    //   return;
    // }
    // activeObject.clipPath = null;
    // const activeSelection = activeObject.toActiveSelection();
    // // @ts-ignore
    // activeSelection._objects.forEach(object => {
    //   object.clipPath = frame;
    // });
    // this.state.setActiveObject(activeSelection);
    // this.canvas.requestRenderAll();
    // this.editor.history.save();
    // this.updateContextObjects();
  };

  // 更新上下文
  updateContextObjects = () => {
    const objects = this.canvas.getObjects();
    this.state.setObjects(objects);
  };
}

export default ObjectsHandler;
