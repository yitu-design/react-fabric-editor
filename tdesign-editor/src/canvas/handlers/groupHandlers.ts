/**
 * 组处理程序
 */
import { fabric } from 'fabric';
import Handlers from './handlers';
import { nanoid } from 'nanoid';

class GroupHandlers {
  constructor(private handlers: Handlers) {}

  group() {
    const { canvas } = this.handlers;
    const activeObj = canvas.getActiveObject() as fabric.ActiveSelection;
    if (activeObj && activeObj.type === 'activeSelection') {
      const activegroup = activeObj.toGroup();
      const objectsInGroup = activegroup.getObjects();
      activegroup.clone((newgroup: fabric.Group) => {
        newgroup.set('id', nanoid());
        canvas.remove(activegroup);
        objectsInGroup.forEach((object) => {
          canvas.remove(object);
        });
        canvas.add(newgroup);
        canvas.setActiveObject(newgroup);

        this.handlers.historyHandlers.save('group');
      });
    }
  }

  unGroup() {
    const { canvas } = this.handlers;

    const activeObject = canvas.getActiveObject() as fabric.Group;
    if (activeObject) {
      // 先获取当前选中的对象，然后打散
      const activeObjectList = activeObject.getObjects();
      activeObject.toActiveSelection();
      for (const item of activeObjectList) {
        item.set('id', nanoid());
      }
      canvas.discardActiveObject().renderAll();

      this.handlers.historyHandlers.save('ungroup');
    }
  }
}

export default GroupHandlers;
