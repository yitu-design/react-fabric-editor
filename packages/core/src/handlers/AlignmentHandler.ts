import { FabricObject, ActiveSelection } from 'fabric';
import Base from './Base';

class AlignmentHandler extends Base {
  /**
   * Moves an object to the top of the frame. If multiple objects are selected,
   * will move all objects to the top of the selection.
   */
  alignTop = (id?: string) => {
    const workarea = this.editor.workareaHandler.getWorkarea();

    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }

    if (refObject) {
      if (refObject instanceof ActiveSelection) {
        const selectedObjects = refObject.getObjects();
        const refTop = refObject.top;
        this.canvas.discardActiveObject();
        selectedObjects.forEach(object => {
          const currentObject = object;
          currentObject.set({
            top: refTop,
          });
        });
        const selection = new ActiveSelection(selectedObjects, {
          canvas: this.canvas,
        }) as FabricObject;
        this.canvas.setActiveObject(selection);
      } else {
        const currentObject = refObject;
        currentObject.set({
          top: workarea?.top,
        });
        currentObject.setCoords();
      }
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('update');
    }
  };

  /**
   * Moves an object to the middle of the frame. If multiple objects are selected,
   * will move all objects to the middle of the selection.
   */
  alignMiddle = (id?: string) => {
    const workarea = this.editor.workareaHandler.getWorkarea();
    let refObject = this.canvas.getActiveObject() as Required<FabricObject>;
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }

    if (refObject) {
      if (refObject instanceof ActiveSelection) {
        const selectedObjects = refObject.getObjects();
        const refTop = refObject.top;
        const refHeight = refObject.height;
        this.canvas.discardActiveObject();
        selectedObjects.forEach(object => {
          const currentObject = object;
          const currentObjectHeight = currentObject.getScaledHeight();
          currentObject.set({
            top: refTop + refHeight / 2 - currentObjectHeight / 2,
          });
        });
        const selection = new ActiveSelection(selectedObjects, {
          canvas: this.canvas,
        });
        this.canvas.setActiveObject(selection);
      } else {
        const currentObject = refObject;
        const currentObjectHeight = currentObject.getScaledHeight();
        const workareaSize = workarea ? workarea : { top: 0, height: 0 };
        currentObject.set({
          top: workareaSize.top + workareaSize.height / 2 - currentObjectHeight / 2,
        });
        currentObject.setCoords();
      }
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('update');
    }
  };

  /**
   * Moves an object to the bottom of the frame. If multiple objects are selected,
   * will move all objects to the bottom of the selection.
   */
  alignBottom = (id?: string) => {
    const workarea = this.editor.workareaHandler.getWorkarea();
    let refObject = this.canvas.getActiveObject() as Required<FabricObject>;
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }

    if (refObject) {
      if (refObject instanceof ActiveSelection) {
        const selectedObjects = refObject.getObjects();
        const refTop = refObject.top;
        const refHeight = refObject.height;
        this.canvas.discardActiveObject();
        selectedObjects.forEach(object => {
          const currentObject = object;
          const currentObjectHeight = currentObject.getScaledHeight();
          currentObject.set({
            top: refTop + refHeight - currentObjectHeight,
          });
        });
        const selection = new ActiveSelection(selectedObjects, {
          canvas: this.canvas,
        });
        this.canvas.setActiveObject(selection);
      } else {
        const currentObject = refObject;
        const currentObjectHeight = currentObject.getScaledHeight();
        const workareaSize = workarea ? workarea : { top: 0, height: 0 };
        currentObject.set({
          top: workareaSize.top + workareaSize.height - currentObjectHeight,
        });
        currentObject.setCoords();
      }
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('update');
    }
  };

  /**
   * Moves an object to the left of the frame. If multiple objects are selected,
   * will move all objects to the left of the selection.
   */
  alignLeft = (id?: string) => {
    const workarea = this.editor.workareaHandler.getWorkarea();
    let refObject = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }

    if (refObject) {
      if (refObject instanceof ActiveSelection) {
        const selectedObjects = refObject.getObjects();
        const refLeft = refObject.left;
        this.canvas.discardActiveObject();
        selectedObjects.forEach(object => {
          const currentObject = object;
          currentObject.set({
            left: refLeft,
          });
        });
        const selection = new ActiveSelection(selectedObjects, {
          canvas: this.canvas,
        });
        this.canvas.setActiveObject(selection);
      } else {
        const currentObject = refObject;
        currentObject.set({
          left: workarea?.left || 0,
        });
        currentObject.setCoords();
      }
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('update');
    }
  };

  /**
   * Moves an object to the center of the frame. If multiple objects are selected,
   * will move all objects to the center of the selection.
   */
  alignCenter = (id?: string) => {
    const workarea = this.editor.workareaHandler.getWorkarea();
    let refObject = this.canvas.getActiveObject() as Required<FabricObject>;
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }

    if (refObject) {
      if (refObject instanceof ActiveSelection) {
        const selectedObjects = refObject.getObjects();
        const refLeft = refObject.left;
        const refWidth = refObject.width;
        this.canvas.discardActiveObject();
        selectedObjects.forEach(object => {
          const currentObject = object;
          const currentObjectWidth = currentObject.getScaledWidth();
          currentObject.set({
            left: refLeft + refWidth / 2 - currentObjectWidth / 2,
          });
        });
        const selection = new ActiveSelection(selectedObjects, {
          canvas: this.canvas,
        });
        this.canvas.setActiveObject(selection);
      } else {
        const currentObject = refObject;
        const currentObjectWidth = currentObject.getScaledWidth();
        const workareaSize = workarea ? workarea : { left: 0, width: 0 };
        currentObject.set({
          left: workareaSize.left + workareaSize.width / 2 - currentObjectWidth / 2,
        });
        currentObject.setCoords();
      }
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('update');
    }
  };

  /**
   * Moves an object to the right of the frame. If multiple objects are selected,
   * will move all objects to the right of the selection.
   */
  alignRight = (id?: string) => {
    const workarea = this.editor.workareaHandler.getWorkarea();
    let refObject = this.canvas.getActiveObject() as Required<FabricObject>;
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      if (refObject instanceof ActiveSelection) {
        const selectedObjects = refObject.getObjects();
        const refLeft = refObject.left;
        const refWidth = refObject.width;
        this.canvas.discardActiveObject();
        selectedObjects.forEach(object => {
          const currentObject = object;
          const currentObjectWidth = currentObject.getScaledWidth();
          currentObject.set({
            left: refLeft + refWidth - currentObjectWidth,
          });
        });
        const selection = new ActiveSelection(selectedObjects, {
          canvas: this.canvas,
        });
        this.canvas.setActiveObject(selection);
      } else {
        const currentObject = refObject;
        const currentObjectWidth = currentObject.getScaledWidth();
        const workareaSize = workarea ? workarea : { left: 0, width: 0 };
        currentObject.set({
          left: workareaSize.left + workareaSize.width - currentObjectWidth,
        });
        currentObject.setCoords();
      }
      this.canvas.requestRenderAll();
      this.editor.historyHandler.save('update');
    }
  };

  /**
   * 垂直均匀分布
   */
  yequation() {
    const { canvas } = this;
    const activeObject = canvas.getActiveObject();
    // width属性不准确，需要坐标换算
    function getItemHeight(item: FabricObject) {
      let y1 = Infinity,
        y2 = -Infinity;
      const coords = item.aCoords;
      for (const key in coords) {
        const coordKey = key as keyof typeof coords;
        if (item.aCoords[coordKey].y < y1) {
          y1 = item.aCoords[coordKey].y;
        }
        if (item.aCoords[coordKey].y > y2) {
          y2 = item.aCoords[coordKey].y;
        }
      }
      return y2 - y1;
    }
    // 获取所有元素高度
    function getAllItemHeight() {
      const activeObjects = activeObject as ActiveSelection;
      let count = 0;
      activeObjects.forEachObject((item: FabricObject) => {
        count += getItemHeight(item);
      });
      return count;
    }
    // 获取平均间距
    function spacHeight() {
      if (!activeObject) return;
      const activeObjects = activeObject as ActiveSelection;
      const count = getAllItemHeight();
      const allSpac = activeObjects.height - count;
      return allSpac / (activeObjects._objects.length - 1);
    }
    // 获取当前元素之前所有元素的高度（基于排序后的数组）
    function getItemTop(sortedObjects: FabricObject[], i: number) {
      if (i === 0) return 0;
      let height = 0;
      for (let index = 0; index < i; index++) {
        height += getItemHeight(sortedObjects[index]);
      }
      return height;
    }

    if (activeObject && activeObject instanceof ActiveSelection) {
      const selectedObjects = activeObject.getObjects();
      // 按 top 排序
      selectedObjects.sort((a, b) => a.top - b.top);
      // 平均间距计算
      const itemSpac = spacHeight() as number;
      // 组原点高度
      const yHeight = Number(activeObject.height) / 2;
      // 使用排序后的数组遍历，保证顺序正确
      selectedObjects.forEach((item: FabricObject, i: number) => {
        const preHeight = getItemTop(selectedObjects, i);
        const top = itemSpac * i + preHeight - yHeight;
        item.set('top', top);
      });
    }

    const objecs = canvas.getActiveObjects();
    canvas.discardActiveObject();
    objecs.forEach(item => {
      let y = Infinity;
      const coords = item.aCoords;
      for (const key in coords) {
        const coordKey = key as keyof typeof coords;
        if (item.aCoords[coordKey].y < y) {
          y = item.aCoords[coordKey].y;
        }
      }
      item.set('top', 2 * item.top - y);
    });

    const sel = new ActiveSelection(objecs, {
      canvas: canvas,
    });
    canvas.setActiveObject(sel);
    canvas.requestRenderAll();
    this.editor.historyHandler.saveDebounced('update');
  }

  /**
   * 水平均匀分布
   */
  xequation() {
    const { canvas } = this;
    const activeObject = canvas.getActiveObject();
    // width属性不准确，需要坐标换算
    function getItemWidth(item: FabricObject) {
      let x1 = Infinity,
        x2 = -Infinity;
      const coords = item.aCoords;
      for (const key in coords) {
        const coordKey = key as keyof typeof coords;
        if (item.aCoords[coordKey].x < x1) {
          x1 = item.aCoords[coordKey].x;
        }
        if (item.aCoords[coordKey].x > x2) {
          x2 = item.aCoords[coordKey].x;
        }
      }
      return x2 - x1;
    }
    // 获取所有元素高度
    function getAllItemHeight() {
      let count = 0;
      if (activeObject) {
        const activeObjects = activeObject as ActiveSelection;
        activeObjects.forEachObject((item: FabricObject) => {
          count += getItemWidth(item);
        });
      }

      return count;
    }
    function spacWidth() {
      const count = getAllItemHeight();
      if (activeObject) {
        const activeObjects = activeObject as ActiveSelection;
        const allSpac = Number(activeObjects.width) - count;
        return allSpac / (activeObjects._objects.length - 1);
      }
    }
    // 获取当前元素之前所有元素的宽度（基于排序后的数组）
    function getItemLeft(sortedObjects: FabricObject[], i: number) {
      if (i === 0) return 0;
      let width = 0;
      for (let index = 0; index < i; index++) {
        width += getItemWidth(sortedObjects[index]);
      }
      return width;
    }

    if (activeObject && activeObject instanceof ActiveSelection) {
      const selectedObjects = activeObject.getObjects();
      // 按 left 排序
      selectedObjects.sort((a, b) => a.left - b.left);
      // 平均间距计算
      const itemSpac = spacWidth() as number;
      // 组原点宽度
      const yHeight = Number(activeObject.width) / 2;
      // 使用排序后的数组遍历，保证顺序正确
      selectedObjects.forEach((item: FabricObject, i: number) => {
        const preHeight = getItemLeft(selectedObjects, i);
        const top = itemSpac * i + preHeight - yHeight;
        item.set('left', top);
      });
    }

    const objecs = canvas.getActiveObjects();
    canvas.discardActiveObject();
    objecs.forEach((item: FabricObject) => {
      let x = Infinity;
      const coords = item.aCoords;
      for (const key in coords) {
        const coordKey = key as keyof typeof coords;
        if (item.aCoords[coordKey].x < x) {
          x = item.aCoords[coordKey].x;
        }
      }
      item.set('left', 2 * item.left - x);
    });

    const sel = new ActiveSelection(objecs, {
      canvas: canvas,
    });
    canvas.setActiveObject(sel);
    canvas.requestRenderAll();
    this.editor.historyHandler.saveDebounced('update');
  }
}
export default AlignmentHandler;
