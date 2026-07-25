/**
 * 对象处理 主要对画布上的对象进行处理
 */
import { FabricObject, ActiveSelection, Group, Point, Textbox, Gradient, Path, Rect, Circle, Ellipse, Triangle, FabricImage, util } from 'fabric';
import { generateObjectId } from '../utils/id';
import { isArray } from 'lodash-es';

import Base from './Base';
import { ILayer, ILayerOptions, ShadowOptions } from '../common';
import ObjectImporter from '../utils/object-importer';
import { setObjectShadow } from '../utils/fabric';

class ObjectsHandler extends Base {
  public clipboard: any;
  public isCut: any;
  public copyStyleClipboard: any;

  private async duplicate(object: FabricObject, callback: (clones: FabricObject[]) => void) {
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

        const clone = await obj.clone(['keyValues', 'src']);

        clone.clipPath = undefined;
        clone.id = generateObjectId();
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
      }
    } else if (object instanceof Group) {
      console.log('复制的是组');
      const clone = await object.clone(['keyValues', 'src']);
      clone.id = generateObjectId();
      clone.set({
        left: clone.left! + 10,
        top: clone.top! + 10,
      });
      this.canvas.add(clone);
      callback([clone]);
    } else {
      console.log('复制单个元素');
      const clone = await object.clone(['keyValues', 'src']);
      clone.clipPath = undefined;
      clone.id = generateObjectId();
      clone.set({
        left: clone.left! + 10,
        top: clone.top! + 10,
      });
      this.canvas.add(clone);
      callback([clone]);
    }
  }

  /**
   *
   * 公共的属性设置（可以设置大部分属性）
   * @param options object properties to be updated
   * @param id if provided, will update the update by id
   */
  // 判断是否为渐变色配置对象
  private isGradientConfig = (value: any): boolean => {
    return value !== null && typeof value === 'object' && !Array.isArray(value) && 'colorStops' in value;
  };

  /**
   * 添加元素
   * @param item
   * @param centered
   * @param loaded
   * @param group
   */
  async add(item: Partial<ILayer>, centered = true, loaded = false, group = false) {
    const { canvas } = this;
    const options = this.editor.workareaHandler.options;
    const objectImporter = new ObjectImporter(this.editor);
    const refItem = item as unknown as ILayer;

    const object: FabricObject = await objectImporter.import(refItem, options);

    canvas.add(object);
    canvas.setActiveObject(object);

    this.editor.historyHandler.save('add');
  }

  /**
   * 批量添加元素
   * @param json json 字符串
   */
  async addJson(json: { [key: string]: string } | string, isHistory = true, autoSelect = true) {
    // 如果是图片类型的 JSON，确保带上 crossOrigin 避免跨域污染 canvas
    const jsonObj = typeof json === 'string' ? JSON.parse(json) : json;
    if (jsonObj.type === 'image' && !jsonObj.crossOrigin) {
      jsonObj.crossOrigin = 'anonymous';
    }

    const objects = (await util.enlivenObjects([jsonObj])) as FabricObject[];

    for (const element of objects) {
      element.id = generateObjectId();
      element.name = `addJson_${element.id}`;
      this.canvas.add(element);
      if (autoSelect) {
        this.canvas.setActiveObject(element);
      }
    }

    if (isHistory) {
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
      this.editor.historyHandler.saveDebounced('update');
    }
  }

  /**
   * 设置当前选中对象（含多选 ActiveSelection）的旋转角。
   * 必须用 Fabric 的 rotate()：对象默认 origin 为 left/top，直接 set({ angle })
   * 会绕左上角转；rotate() 在 centeredRotation 下会固定中心点。
   */
  setAngle = (angle: number) => {
    const refObject = this.canvas.getActiveObject();
    if (!refObject || refObject.lockRotation) return;

    const normalized = ((Math.round(angle) % 360) + 360) % 360;
    refObject.rotate(normalized);
    refObject.setCoords();
    this.canvas.requestRenderAll();
    this.editor.historyHandler.saveDebounced('update');
  };

  /**
   * 更新对象属性
   * @param options 属性配置选项
   * @param id 对象ID，可选
   * @param isDebounced 是否使用截流版的存储
   * - 他有副作用，回去触发截流版的存储
   */
  update = (options: Partial<ILayerOptions>, id?: string, isDebounced?: boolean) => {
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
            // 多选旋转角只作用在 ActiveSelection 本身，避免把每个子元素 angle 都改成同一值
            if (property === 'angle') continue;
            const key = property as keyof FabricObject;
            const value = options[key];
            if (value !== undefined) {
              // 判断是否为渐变色配置
              if (this.isGradientConfig(value)) {
                obj.set(key, new Gradient(value as any));
              } else {
                obj.set(key, value);
              }
            }
          }
        });
        // 同时更新 ActiveSelection 本身的某些属性
        for (const property in options) {
          const key = property as keyof FabricObject;
          const value = options[key];
          // 只有某些属性适用于 ActiveSelection 本身
          if (value === undefined) continue;
          if (key === 'angle' && typeof value === 'number') {
            refObject.rotate(value);
          } else if (key === 'opacity' || key === 'visible') {
            refObject.set(key, value);
          }
        }
      } else {
        // 单个对象，直接更新属性
        for (const property in options) {
          const key = property as keyof FabricObject;
          const value = options[key];
          if (value !== undefined) {
            // 角度必须走 rotate()，否则会绕 left/top 原点转
            if (key === 'angle' && typeof value === 'number') {
              refObject.rotate(value);
            } else if (this.isGradientConfig(value)) {
              // 判断是否为渐变色配置
              refObject.set(key, new Gradient(value as any));
            } else {
              refObject.set(key, value);
            }
          }
        }
      }
      canvas.requestRenderAll();
      refObject.setCoords();

      if (!isDebounced) {
        this.editor.historyHandler.saveDebounced('update');
      } else {
        this.editor.historyHandler.save('update');
      }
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
    // this.editor.workareaHandler.workarea.set({ fill: '#fff' });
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

    this.editor.historyHandler.save('remove');
  };

  clone = () => {
    if (this.canvas) {
      const activeObject = this.canvas.getActiveObject();
      if (activeObject) {
        this.duplicate(activeObject, duplicates => {
          this.canvas.discardActiveObject(); // 先取消原选区
          if (duplicates.length > 1) {
            console.log('多选的', duplicates);
            const selection = new ActiveSelection(duplicates, {
              canvas: this.canvas,
            });
            this.canvas.setActiveObject(selection);
          } else {
            console.log('单选的', duplicates);
            this.canvas.setActiveObject(duplicates[0]);
          }
          this.canvas.requestRenderAll();
          this.editor.historyHandler.save('add');
        });
      }
    }
  };

  /**
   * 移动箭头
   * @param direction 方向
   * @param amount 移动距离
   * @param id 对象ID，可选
   */
  arrowMoving({ direction, amount, id }: { direction: 'up' | 'down' | 'left' | 'right'; amount: number; id?: string }) {
    const activeObject = id ? this.findOneById(id) : this.canvas.getActiveObject();
    if (activeObject) {
      switch (direction) {
        case 'up':
          activeObject.set('top', activeObject.top! - amount);
          break;
        case 'down':
          activeObject.set('top', activeObject.top! + amount);
          break;
        case 'left':
          activeObject.set('left', activeObject.left! - amount);
          break;
        case 'right':
          activeObject.set('left', activeObject.left! + amount);
          break;
      }
      activeObject.setCoords();
      this.canvas.requestRenderAll();
      this.editor.historyHandler.saveDebounced('update');
    }
  }

  select = (id?: string) => {
    this.canvas.discardActiveObject();
    if (id) {
      const [object] = this.findById(id) as FabricObject[];
      if (object) {
        // this.canvas.disableEvents();
        this.canvas.setActiveObject(object);
        if (object.group) {
          object.hasControls = false;
        }
        // this.canvas.enableEvents();
        this.canvas.requestRenderAll();

        const activeObject = this.canvas.getActiveObject();
        if (activeObject) {
          this.state.setActiveObject([activeObject.id!]);
        }
      }
    } else {
      const filteredObjects = this.canvas.getObjects().filter(object => {
        if (object.id === 'workarea') {
          return false;
        } else if (!object.evented) {
          return false;
        } else if (object.locked) {
          return false;
        }
        return true;
      });
      if (!filteredObjects.length) {
        return;
      }
      if (filteredObjects.length === 1) {
        this.canvas.setActiveObject(filteredObjects[0]);
        this.canvas.renderAll();

        this.state.setActiveObject(filteredObjects.map(obj => obj.id!));
        return;
      }
      const activeSelection = new ActiveSelection(filteredObjects, {
        canvas: this.canvas,
      });
      this.canvas.setActiveObject(activeSelection);
      this.canvas.renderAll();

      this.state.setActiveObject(activeSelection._objects.map(obj => obj.id!));
    }
  };

  /**
   * selectElements
   * @param ary 设置选中指定的的fabric元素
   */
  selectElements(ary: FabricObject[]) {
    this.canvas.discardActiveObject(); // 一定要取消选择，确保每次都是 selection:created
    if (ary.length > 1) {
      const selectEle: FabricObject[] = [];
      for (const item of ary) {
        const obj = this.canvas.getObjects().find(k => k.id === item.id);
        if (obj) {
          selectEle.push(obj);
        }
      }
      if (selectEle.length) {
        const activeSelection = new ActiveSelection(selectEle, {
          canvas: this.canvas,
        });
        this.canvas.setActiveObject(activeSelection);
        this.canvas.renderAll();
      }
    } else {
      const obj = this.canvas.getObjects().find(item => item.id === ary[0].id);
      if (obj) {
        this.canvas.setActiveObject(obj);
        this.canvas.renderAll();
      }
    }
  }

  deselect = () => {
    this.canvas.discardActiveObject();
    this.canvas.requestRenderAll();
    this.state.setActiveObject([]);
  };

  findByName = (name: string) => {
    return this.canvas.getObjects().filter(o => o.name === name);
  };

  removeByName = (name: string) => {
    this.canvas.getObjects().forEach(o => {
      if (o.name === name) {
        this.canvas.remove(o);
      }
    });
    this.canvas.requestRenderAll();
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
      }
    });
    this.canvas.requestRenderAll();
  };

  /**
   * Set object shadow
   * @param options ShadowOptions
   */
  setShadow = (options: ShadowOptions) => {
    const activeObject = this.canvas.getActiveObject();
    if (activeObject instanceof Group) {
      activeObject._objects.forEach(object => {
        setObjectShadow(object, options);
      });
    } else {
      setObjectShadow(activeObject, options);
    }
    this.canvas.requestRenderAll();
    this.editor.historyHandler.saveDebounced('update');
  };

  /**
   * Group selected objects
   */
  group = () => {
    const activeObjects = this.canvas.getActiveObjects();
    if (!activeObjects) return;
    this.canvas.discardActiveObject();
    const id = generateObjectId();
    const group = new Group(activeObjects, {
      interactive: false,
      subTargetCheck: true,
    });
    group.id = id;
    group.name = 'group_' + id;
    this.canvas.remove(...activeObjects);
    this.canvas.add(group);
    this.canvas.setActiveObject(group);

    this.editor.historyHandler.save('group');
  };

  ungroup = () => {
    const activeObject = this.canvas.getActiveObject() as Group;
    if (!activeObject) return;
    const objects = activeObject.removeAll();
    this.canvas.discardActiveObject();
    if (activeObject.group) {
      activeObject.group.add(...objects);
      activeObject.group.remove(activeObject);
    } else {
      this.canvas.add(...objects);
      this.canvas.remove(activeObject);
    }
    // 选中解组后的所有对象
    if (objects.length > 0) {
      const selection = new ActiveSelection(objects, { canvas: this.canvas });
      this.canvas.setActiveObject(selection);
    }
    this.canvas.renderAll();

    this.editor.historyHandler.save('ungroup');
  };

  /**
   * 创建路径元素
   * @param path
   * @param left
   * @param top
   */
  createPathElement(path: string, left?: number, top?: number) {
    const id = generateObjectId();
    const pathElement = new Path(path, {
      id: id,
      left: left ? left : 0,
      top: top ? top : 0,
      hasControls: true,
      hasBorders: true,
      opacity: 1,
      originX: 'left',
      originY: 'top',
      fill: '#ccc',
      name: `path_${id}`,
      strokeWidth: 0,
    });
    // 适配到工作区 80% 的尺寸
    const workarea = this.editor.workareaHandler.getWorkarea();
    const targetWidth = workarea?.width! * 0.8;
    const targetHeight = workarea?.height! * 0.8;
    const pathScale = Math.min(targetWidth / pathElement.width!, targetHeight / pathElement.height!);
    pathElement.scaleX = pathScale;
    pathElement.scaleY = pathScale;
    // 居中定位
    pathElement.left -= (pathElement.width! * pathScale) / 2;
    pathElement.top -= (pathElement.height! * pathScale) / 2;
    this.renderCanvas(pathElement);

    this.editor.historyHandler.save('add');
  }

  /**
   * 使用fabric自带的创建图形的方法
   * - TODO：不知道有没有必要存在，理论上一个path方法就够了
   * @param type
   * @param left
   * @param top
   */
  createShapeElement(type: string, left?: number, top?: number) {
    const id = generateObjectId();
    let shapeElement: any;
    switch (type) {
      case 'rect':
        shapeElement = new Rect({
          id: id,
          left: left ? left : 0,
          top: top ? top : 0,
          hasControls: true,
          hasBorders: true,
          opacity: 1,
          originX: 'left',
          originY: 'top',
          fill: '#ccc',
          name: `rect_${id}`,
          width: 200,
          height: 200,
          strokeWidth: 0,
        });
        break;
      case 'circle':
        shapeElement = new Circle({
          id: id,
          left: left ? left : 0,
          top: top ? top : 0,
          hasControls: true,
          hasBorders: true,
          opacity: 1,
          originX: 'left',
          originY: 'top',
          fill: '#ccc',
          name: `circle_${id}`,
          radius: 100,
          strokeWidth: 0,
        });
        break;
      case 'ellipse':
        shapeElement = new Ellipse({
          id: id,
          left: left ? left : 0,
          top: top ? top : 0,
          hasControls: true,
          hasBorders: true,
          opacity: 1,
          originX: 'left',
          originY: 'top',
          fill: '#ccc',
          name: `ellipse_${id}`,
          rx: 200,
          ry: 100,
          strokeWidth: 0,
        });
        break;
      case 'triangle':
        shapeElement = new Triangle({
          id: id,
          left: left ? left : 0,
          top: top ? top : 0,
          hasControls: true,
          hasBorders: true,
          opacity: 1,
          originX: 'left',
          originY: 'top',
          fill: '#ccc',
          name: `triangle_${id}`,
          width: 200,
          height: 200,
          strokeWidth: 0,
        });
        break;
      default:
        break;
    }
    if (shapeElement) {
      const workarea = this.editor.workareaHandler.getWorkarea();
      // 获取形状实际尺寸
      let shapeWidth: number;
      let shapeHeight: number;
      if (type === 'circle') {
        shapeWidth = shapeHeight = shapeElement.radius * 2;
      } else if (type === 'ellipse') {
        shapeWidth = shapeElement.rx * 2;
        shapeHeight = shapeElement.ry * 2;
      } else {
        shapeWidth = shapeElement.width!;
        shapeHeight = shapeElement.height!;
      }
      // 适配到工作区 80% 的尺寸
      const targetWidth = workarea?.width! * 0.8;
      const targetHeight = workarea?.height! * 0.8;
      const shapeScale = Math.min(targetWidth / shapeWidth, targetHeight / shapeHeight);
      shapeElement.scaleX = shapeScale;
      shapeElement.scaleY = shapeScale;
      // 居中定位
      shapeElement.left -= (shapeWidth * shapeScale) / 2;
      shapeElement.top -= (shapeHeight * shapeScale) / 2;

      this.renderCanvas(shapeElement);

      this.editor.historyHandler.save('add');
    } else {
      console.warn('未知的shape类型');
    }
  }

  /**
   * 创建剪切蒙版
   * @param shape PathPoolItem
   */
  createMaskElement(element: FabricImage, shape: any) {
    console.log('创建剪切蒙版', shape);

    // 获取图片的实际尺寸（考虑缩放）
    const imgWidth = element.width! * element.scaleX!;
    const imgHeight = element.height! * element.scaleY!;

    // shape 的原始尺寸（viewBox）
    const [shapeWidth, shapeHeight] = shape.viewBox || [200, 200];

    // 计算缩放比例，保持比例不变形（取较小的比例让形状完全在图片内）
    const scaleX = imgWidth / shapeWidth;
    const scaleY = imgHeight / shapeHeight;
    const scale = Math.min(scaleX, scaleY);

    // 通用的缩放和定位参数
    const commonOptions = {
      scaleX: scale / element.scaleX!,
      scaleY: scale / element.scaleY!,
      left: -((shapeWidth * scale) / element.scaleX!) / 2,
      top: -((shapeHeight * scale) / element.scaleY!) / 2,
    };

    let clipPath;

    if (shape.type) {
      // 使用原生形状
      switch (shape.type) {
        case 'rect':
          clipPath = new Rect({
            width: shapeWidth,
            height: shapeHeight,
            ...commonOptions,
          });
          break;
        case 'circle':
          // 圆形取宽高的较小值作为直径
          const radius = Math.min(shapeWidth, shapeHeight) / 2;
          clipPath = new Circle({
            radius,
            ...commonOptions,
          });
          break;
        case 'ellipse':
          // 椭圆：rx/ry 定义实际形状，但需要基于椭圆实际尺寸来缩放
          // 椭圆实际宽高是 rx*2 x ry*2
          const rx = shapeWidth;
          const ry = shapeHeight / 2;
          const ellipseWidth = rx * 2; // 椭圆实际宽度
          const ellipseHeight = ry * 2; // 椭圆实际高度
          // 基于椭圆实际尺寸计算缩放
          const ellipseScale = Math.min(imgWidth / ellipseWidth, imgHeight / ellipseHeight);
          clipPath = new Ellipse({
            rx,
            ry,
            scaleX: ellipseScale / element.scaleX!,
            scaleY: ellipseScale / element.scaleY!,
            left: -((ellipseWidth * ellipseScale) / element.scaleX!) / 2,
            top: -((ellipseHeight * ellipseScale) / element.scaleY!) / 2,
          });
          break;
        case 'triangle':
          clipPath = new Triangle({
            width: shapeWidth,
            height: shapeHeight,
            ...commonOptions,
          });
          break;
        default:
          // 未知类型，回退到 Path
          clipPath = new Path(shape.path, commonOptions);
          break;
      }
    } else {
      // 没有 type，使用 Path
      clipPath = new Path(shape.path, commonOptions);
    }

    element.set({ clipPath });
    this.canvas.renderAll();

    this.editor.historyHandler.save('update');
  }

  // 添加到画布
  renderCanvas(element: FabricObject) {
    this.canvas.viewportCenterObject(element);
    this.canvas.add(element);
    this.canvas.setActiveObject(element);
    this.canvas.renderAll();
  }

  // 更新上下文
  updateContextObjects = () => {
    // 排除参考线（isGuideline = true），避免它们进入持久化与变更检测
    const objects = this.canvas.getObjects().filter(obj => !(obj as any).isGuideline);
    this.state.setObjects(objects.map(obj => obj.toJSON()));
  };
}

export default ObjectsHandler;
