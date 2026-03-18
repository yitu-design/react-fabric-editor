import { Rect } from 'fabric';
import Base from './Base';
import { ITemplate } from '../interface';

/**
 * 多页面处理器
 */
class SceneHandler extends Base {
  async importFromJSON(template: ITemplate) {
    this.editor.objectsHandler.clear();

    // 记录当前画布尺寸（loadFromJSON 会覆盖 canvas 的 width/height）
    const { canvasContainer } = this.editor;
    const canvasWidth = canvasContainer.offsetWidth;
    const canvasHeight = canvasContainer.offsetHeight;

    // 格式化 template 数据：id 转字符串 + workarea 补全锁定属性
    if (template.objects && Array.isArray(template.objects)) {
      template.objects = this.formatObjects(template.objects);
    }

    console.log('template.objects ---> ', template.objects);

    // 这是一种最快的加载方式
    await this.canvas.loadFromJSON(template);

    // 恢复正确的画布尺寸（setWidth/setHeight 已弃用，使用 setDimensions）
    this.canvas.setDimensions({ width: canvasWidth, height: canvasHeight });

    // 重要：loadFromJSON 会重新创建所有对象，需要重新获取 workarea 引用
    const newWorkarea = this.canvas.getObjects().find(o => o.id === 'workarea') as Rect;
    if (newWorkarea) {
      this.editor.workareaHandler.workarea = newWorkarea;
    }

    this.editor.workareaHandler.auto(); // 适配屏幕
    this.editor.historyHandler.initialize(); // 初始化历史记录
    this.editor.objectsHandler.updateContextObjects(); // 更新objects数据

    return newWorkarea;
  }

  /**
   * 格式化对象数据（递归处理 group）
   * - id 强制转为字符串
   * - image 补全 crossOrigin，防止 canvas 被污染无法导出
   * - workarea 补全锁定属性
   */
  private formatObjects(objects: any[]): any[] {
    return objects.map((obj: any) => {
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
