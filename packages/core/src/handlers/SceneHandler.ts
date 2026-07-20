import { Rect, Point } from 'fabric';
import Base from './Base';
import { ITemplate } from '../common';
import type { ExportOptions } from './RendererHandler';

export interface SceneChangePayload {
  fromId?: string;
  toId?: string;
  workarea?: Rect | null;
}

export interface BlankSceneOptions {
  width: number;
  height: number;
  background?: string | Record<string, unknown> | null;
}

/**
 * 多页面处理器
 */
class SceneHandler extends Base {
  exportToJSON(): ITemplate {
    return JSON.parse(JSON.stringify(this.editor.rendererHandler.toJSON())) as ITemplate;
  }

  createBlankScene({ width, height, background }: BlankSceneOptions): ITemplate {
    const json = this.exportToJSON() as ITemplate & { objects?: any[] };
    const workarea = (json.objects || []).find((obj: any) => obj.id === 'workarea');
    const fill = (background ?? workarea?.fill ?? '#ffffff') as any;

    if (!workarea) {
      return json;
    }

    return {
      ...json,
      objects: [
        {
          ...workarea,
          width,
          height,
          fill,
        },
      ] as ITemplate['objects'],
    };
  }

  async toThumbnail(options?: Pick<ExportOptions, 'multiplier' | 'format' | 'quality'>) {
    return this.editor.rendererHandler.toDataURL({
      multiplier: options?.multiplier ?? 0.2,
      format: options?.format ?? 'png',
      quality: options?.quality,
    });
  }

  async switchScene(template: ITemplate, payload: SceneChangePayload = {}) {
    this.editor.emit('scene:willChange', payload);
    this.editor.imageCropHandler.reset();
    this.canvas.discardActiveObject();
    const workarea = await this.importFromJSON(template);
    this.editor.emit('scene:changed', { ...payload, workarea });
    return workarea;
  }

  async importFromJSON(templateInput: ITemplate) {
    // 必须克隆：import 会 mutate objects，否则会污染 store 里缓存的页数据
    const template = JSON.parse(JSON.stringify(templateInput)) as ITemplate;
    this.editor.objectsHandler.clear();

    // 记录当前画布尺寸（loadFromJSON 会覆盖 canvas 的 width/height）
    const { canvasContainer } = this.editor;
    const canvasWidth = canvasContainer.offsetWidth;
    const canvasHeight = canvasContainer.offsetHeight;

    // 记录 origin 为 center 的对象索引和原始坐标
    const centerOriginMap = new Map<number, { left: number; top: number }>();
    if (template.objects && Array.isArray(template.objects)) {
      (template.objects as any[]).forEach((obj: any, i: number) => {
        if (obj.originX === 'center' && obj.originY === 'center') {
          centerOriginMap.set(i, { left: obj.left ?? 0, top: obj.top ?? 0 });
        }
      });
      // 格式化 template 数据：统一 origin 为 left/top + id 转字符串 + workarea 补全锁定属性
      template.objects = this.formatObjects(template.objects);
    }

    // 这是一种最快的加载方式（所有对象都以 originX:left, originY:top 加载）
    await this.canvas.loadFromJSON(template);

    // loadFromJSON 后，对原本 origin 为 center 的对象重新设置坐标
    // 此时 Fabric.js 已渲染完成，textbox 等对象有了真实的宽高
    if (centerOriginMap.size > 0) {
      const canvasObjects = this.canvas.getObjects();
      centerOriginMap.forEach(({ left, top }, index) => {
        const obj = canvasObjects[index];
        if (!obj) return;
        // 告诉 Fabric.js：(left, top) 是 center/center 原点坐标，请转为 left/top 原点
        obj.setPositionByOrigin(new Point(left, top), 'center', 'center');
        obj.setCoords();
      });
    }

    // 恢复正确的画布尺寸（setWidth/setHeight 已弃用，使用 setDimensions）
    this.canvas.setDimensions({ width: canvasWidth, height: canvasHeight });

    // 重要：loadFromJSON 会重新创建所有对象，需要重新获取 workarea 引用
    const newWorkarea = this.canvas.getObjects().find(o => o.id === 'workarea') as Rect;
    if (newWorkarea) {
      this.editor.workareaHandler.workarea = newWorkarea;
    }

    this.editor.workareaHandler.auto(); // 适配屏幕
    this.editor.historyHandler.init(); // 初始化历史记录
    this.editor.objectsHandler.updateContextObjects(); // 更新objects数据

    // 恢复图片轮廓描边（自动模式下会处理所有图片，否则只恢复有 __strokeOptions 的）
    this.editor.imageStrokeHandler.restoreStrokesFromCanvas();

    return newWorkarea;
  }

  /**
   * 格式化对象数据（递归处理 group）
   * - id 强制转为字符串
   * - image 补全 crossOrigin，防止 canvas 被污染无法导出
   * - workarea 补全锁定属性
   * - 如果遇到orginX、orginY为center，需要转换为left/top，对应的left跟top也要换算
   */
  private formatObjects(objects: any[]): any[] {
    return objects.map((obj: any) => {
      // 统一 origin 为 left/top（center 对象的坐标在 loadFromJSON 后再转换）
      obj = { ...obj, originX: 'left', originY: 'top' };

      // id 强制转字符串
      if (obj.id !== undefined) {
        obj = { ...obj, id: String(obj.id) };
      }

      // group 递归处理子对象
      if (obj.type === 'group' && Array.isArray(obj.objects)) {
        obj = { ...obj, objects: this.formatObjects(obj.objects) };
      }

      // image 补全 crossOrigin，避免 Tainted canvas 导出报错
      if (obj.type === 'image' && obj.src && !obj.crossOrigin) {
        obj = { ...obj, crossOrigin: 'anonymous' };
      }

      // workarea 补全锁定属性
      if (obj.id === 'workarea') {
        return {
          strokeWidth: 0,
          name: 'workarea',
          ...obj,
          // 强制锁定，不允许外部数据改变
          selectable: false,
          hasControls: false,
          hoverCursor: 'default',
          evented: false,
          lockMovementX: true,
          lockMovementY: true,
          lockRotation: true,
          lockScalingX: true,
          lockScalingY: true,
        };
      }

      return obj;
    });
  }
}

export default SceneHandler;
