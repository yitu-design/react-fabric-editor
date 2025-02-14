import { fabric } from 'fabric';
import { PROPERTIES_TO_INCLUDE } from '../constants';
import { CanvasObjects } from '../utils/objects';
import { nanoid } from 'nanoid';
import { SelectEvent } from '../utils/types';

import CanvasEventEmitter from '../utils/notifier';
import EventHandlers from './eventHandlers';
import WorkareaHandlers from './workareaHandlers';
import PsdHandlers from './psdHandlers';
import FilterHandlers from './filterHandlers';
import EffectHandlers from './effectHandlers';
import GuidelineHandlers from './guidelineHandlers';
import AddHandlers from './addHandlers';
import LockHandlers from './lockHandlers';
import LayerHandlers from './layerHandlers';
import AlignHandlers from './alignHandlers';
import GroupHandlers from './groupHandlers';
import HistoryHandlers, { TransactionType } from './historyHandlers';
import ImageClipHandlers from './imageClipHandlers';
import ExportHandlers from './exportHandlers';

import { debounce } from 'lodash-es';

export const save = debounce((handler, type: TransactionType) => {
  handler.historyHandlers.save(type);
}, 1000);

// 初始化配置
const initConf = () => {
  // 这里对是提高一些滤镜效果处理的乏值，他默认是2048有些大图就忽略处理了（但是这里扩大后，会导致性能问题）
  // fabric.textureSize = 2048 * 5;

  fabric.Object.prototype.set({
    transparentCorners: false,
    borderColor: '#215db0',
    cornerColor: '#FFF',
    borderScaleFactor: 2.5,
    cornerStyle: 'circle',
    cornerStrokeColor: '#215db0',
    borderOpacityWhenMoving: 1,
  });
};

interface HandlerOption {
  canvasElParent: HTMLDivElement;
  canvasEl: HTMLCanvasElement;
  workareaWidth?: number;
  workareaHeight?: number;
  backgroundColor?: string;
}

class Handlers {
  // 一些私有属性
  private _propertiesToInclude = PROPERTIES_TO_INCLUDE;
  get propertiesToInclude() {
    return this._propertiesToInclude;
  }
  public canvasElParent: HTMLDivElement;
  public canvas: fabric.Canvas;
  public backgroundColor: string;
  public workareaOption: { width: number; height: number };

  public event: CanvasEventEmitter;
  public workareaHandlers: WorkareaHandlers;
  public eventHandlers: EventHandlers;
  public psdHandlers: PsdHandlers;
  public filterHandlers: FilterHandlers;
  public effectHandlers: EffectHandlers;
  public guidelineHandlers: GuidelineHandlers;
  public addHandlers: AddHandlers;
  public lockHandlers: LockHandlers;
  public layerHandlers: LayerHandlers;
  public alignHandlers: AlignHandlers;
  public groupHandlers: GroupHandlers;
  public historyHandlers: HistoryHandlers;
  public imageClipHandlers: ImageClipHandlers;
  public exportHandlers: ExportHandlers;

  constructor(private option: HandlerOption) {
    const { backgroundColor, canvasEl, canvasElParent, workareaHeight, workareaWidth } = this.option;
    this.backgroundColor = backgroundColor || 'rgba(232, 232, 232, 0.9)';

    initConf();
    const canvas = new fabric.Canvas(canvasEl, {
      fireRightClick: true, // 启用右键，button的数字为3
      stopContextMenu: true, // 禁止默认右键菜单
      controlsAboveOverlay: true, // 超出clipPath后仍然展示控制条
      preserveObjectStacking: true, // 当选择画布中的对象时，让对象不在顶层。
    });
    this.canvasElParent = canvasElParent;
    this.canvas = canvas;
    this.workareaOption = {
      width: workareaWidth || 600,
      height: workareaHeight || 400,
    };

    this._initHandler();
  }

  /**
   * 初始化所有控制模块
   */
  private _initHandler() {
    this.event = new CanvasEventEmitter(this);
    this.workareaHandlers = new WorkareaHandlers(this);
    this.eventHandlers = new EventHandlers(this);
    this.psdHandlers = new PsdHandlers(this);
    this.filterHandlers = new FilterHandlers(this);
    this.effectHandlers = new EffectHandlers(this);
    this.guidelineHandlers = new GuidelineHandlers(this);
    this.addHandlers = new AddHandlers(this);
    this.lockHandlers = new LockHandlers(this);
    this.layerHandlers = new LayerHandlers(this);
    this.alignHandlers = new AlignHandlers(this);
    this.groupHandlers = new GroupHandlers(this);
    this.historyHandlers = new HistoryHandlers(this);
    this.imageClipHandlers = new ImageClipHandlers(this);
    this.exportHandlers = new ExportHandlers(this);
  }

  /**
   * 添加元素
   * @param options
   * @param centered
   */
  async addElement(
    options: { id: string; name: string; type: string },
    { skipSelect = false, scale = false, centered = true },
  ) {
    const { type, ...textOptions } = options;
    const element = await CanvasObjects[type].render(textOptions, this);
    if (element) {
      this.addHandlers.addBaseType(element, { skipSelect, scale, centered });

      this.historyHandlers.save('add_element');
      this.event.emit(SelectEvent.UPDATE, Math.random());
      return element;
    }
  }

  /**
   * 设置元素属性
   *  - 文字的：描边、阴影、
   *  - 图片的：模糊、高度、褐调、灰度
   *  - 其他的属性设置等
   * @param target
   * @param options
   */
  setElement(target, options) {
    Object.keys(options).forEach((property) => {
      const value = options[property];

      switch (property) {
        // 灰度
        case 'grayscaleEnabled':
          target.set(property, value);
          this.filterHandlers.changeFiltersByParams('grayscale', value);
          break;
        // 褐调
        case 'sepiaEnabled':
          target.set(property, value);
          this.filterHandlers.changeFilters('sepia', value);
          break;
        // 亮度
        case 'brightnessEnabled':
          target.set(property, value);
          this.filterHandlers.changeFiltersByParams('brightness', value);
          break;
        case 'brightness':
          target.set(property, value);
          this.filterHandlers.changeFiltersByParams('brightness', true);
          break;
        // 模糊
        case 'blurEnabled':
          target.set(property, value);
          this.filterHandlers.changeFiltersByParams('blur', value);
          break;
        case 'blurRadius':
          target.set(property, value);
          this.filterHandlers.changeFiltersByParams('blur', true);
          break;
        // 阴影
        case 'shadowEnabled':
          target.set(property, value);
          // 渲染层的实现
          if (value) {
            this.effectHandlers.setShadow({ blur: 10, color: '#000', offsetX: 10, offsetY: 10 });
          } else {
            this.effectHandlers.setShadow({});
          }
          break;
        case 'shadowBlur':
          this.effectHandlers.setShadowBlur(value);
          break;
        case 'shadowOffsetX':
          this.effectHandlers.setShadowOffsetX(value);
          break;
        case 'shadowOffsetY':
          this.effectHandlers.setShadowOffsetY(value);
          break;
        case 'shadowColor':
          this.effectHandlers.setShadowColor(value);
          break;
        // 蒙版
        case 'clipSrc':
          target.set('cornerRadius', 0);
          target.set(property, value);
          if (value) {
            this.imageClipHandlers.create(value);
          } else {
            this.imageClipHandlers.delete();
          }
          break;
        // 图片圆角
        case 'cornerRadius':
          target.set('clipSrc', ''); // 因为圆角跟蒙版都是同一种实现方式
          target.set(property, value);
          this.effectHandlers.setImageBorderRadius(value);
          break;
        default:
          target.set(property, value);
          break;
      }

      target.setCoords();
      this.canvas.renderAll();

      // 等一下在通知，如果不等一会在更新的话，这样更新跟渲染都会同一时间会造成死循环的
      setTimeout(() => {
        this.event.emit(SelectEvent.UPDATE, Math.random());
        // 这些修改都是UI层的会频繁操作，所以需要防抖
        save(this, 'change');
      });
    });
  }

  /**
   * 删除元素
   */
  remove() {
    const { canvas } = this;
    const activeObject = canvas.getActiveObjects();
    if (activeObject) {
      activeObject.map((item) => canvas.remove(item));
      canvas.requestRenderAll();
      canvas.discardActiveObject();

      this.historyHandlers.save('remove');
      this.event.emit(SelectEvent.UPDATE, Math.random());
    }
  }

  /**
   * 克隆元素
   */
  duplicate() {
    const activeObject = this.canvas.getActiveObject();
    if (activeObject) {
      activeObject.clone((clonedObj) => {
        this.canvas.discardActiveObject();
        clonedObj.set({
          left: clonedObj.left + 10,
          top: clonedObj.top + 10,
          evented: true,
        });
        if (clonedObj.type === 'activeSelection') {
          clonedObj.canvas = this.canvas;
          clonedObj.forEachObject((obj) => {
            obj.set('name', `${obj.name}_clone`);
            obj.set('id', nanoid());
            this.canvas.add(obj);
          });
          clonedObj.setCoords();
        } else {
          clonedObj.set('name', `${clonedObj.name}_clone`);
          clonedObj.set('id', nanoid());
          this.canvas.add(clonedObj);
        }
        this.canvas.setActiveObject(clonedObj);
        this.canvas.requestRenderAll();

        this.historyHandlers.save('duplicate');
        this.event.emit(SelectEvent.UPDATE, Math.random());
      }, this.propertiesToInclude);
    }
  }

  /**
   * 加载JSON
   */
  async loadJSON(jsonFile: string | object, keepHistory?: boolean, callback?: () => void) {
    const temp = typeof jsonFile === 'string' ? JSON.parse(jsonFile) : jsonFile;

    const textPaths: Record<'id' | 'path', any>[] = [];
    temp.objects.forEach((item: any) => {
      !item.id && (item.id = nanoid());
      // 收集所有路径文本元素i-text，并设置path为null
      if (item.type === 'i-text' && item.path) {
        textPaths.push({ id: item.id, path: item.path });
        item.path = null;
      }
    });

    jsonFile = JSON.stringify(temp);

    this.canvas.loadFromJSON(jsonFile, () => {
      this.canvas.renderAll();

      this.event.emit('hookImportAfter', () => {
        this.canvas.renderAll();

        if (keepHistory) {
          this.historyHandlers.save('page');
        } else {
          this.historyHandlers.save('start');
        }

        this.event.emit(SelectEvent.UPDATE, Math.random());
        callback && callback();
      });
    });
  }

  /**
   * 防抖的存储
   * @param type
   */
  debounceSave(type: TransactionType) {
    console.log('debounceSave 执行执行');
    save(this, type);
  }

  /**
   * 清空画布
   */
  clear() {
    this.canvas.getObjects().forEach((obj) => {
      if (obj.id !== 'workarea') {
        this.canvas.remove(obj);
      }
    });
    this.workareaHandlers.setWorkareaBg('#fff');
    this.canvas.discardActiveObject();
    this.canvas.renderAll();
  }

  /**
   * 下载的参数处理
   * @returns
   */
  private _getSaveOption() {
    const workarea = this.canvas.getObjects().find((item: fabric.Object) => item.id === 'workarea');
    const { left, top, width, height } = workarea as fabric.Object;
    const option = {
      name: 'New Image',
      format: 'png',
      quality: 1,
      width,
      height,
      left,
      top,
    };
    return option;
  }

  /**
   * 导出canvas的DataURL
   * @returns
   */
  toDataURL(opt: { [key in string]: any }) {
    const option = this._getSaveOption();
    // 设置画布的视图变换
    this.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);

    const dataUrl = this.canvas.toDataURL(Object.assign({}, option, opt));
    return dataUrl;
  }

  /**
   * 导出JSON数据
   * 导出完整的画布数据，包括所有对象的详细信息
   * 对于图片对象，会包含完整的图片数据（Base64格式）
   * 生成的 JSON 文件体积较大
   * 适用于需要完整保存画布状态的场景
   */
  toJSON() {
    return this.canvas.toJSON(this.propertiesToInclude);
  }

  /**
   * 导出JSON
   * toDatalessJSON 精简版的画布数据
   * 对于图片对象，只保存图片的URL引用，而不是完整的图片数据
   * 生成的 JSON 文件体积较小
   * 适用于需要保存画布结构但不需要完整图片数据的场景
   * @returns JSON
   */
  exportJSON() {
    return this.canvas.toDatalessJSON(this.propertiesToInclude);
  }
}

export default Handlers;
