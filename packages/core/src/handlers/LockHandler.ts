import { FabricObject, ActiveSelection, Group } from 'fabric';
import Base from './Base';

const lockProps = {
  hasControls: false,
  lockMovementY: true,
  lockMovementX: true,
  locked: true,
};

const unlockProps = {
  hasControls: true,
  lockMovementY: false,
  lockMovementX: false,
  locked: false,
};

class LockHandler extends Base {
  /**
   * Lock object movement and disable controls
   */
  public lock = (id?: string) => {
    let refObject: FabricObject | null | undefined = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      if (refObject instanceof ActiveSelection || refObject instanceof Group) {
        refObject.getObjects().forEach(object => {
          object.set(lockProps);
        });
      }
      refObject.set(lockProps);
      this.canvas.requestRenderAll();
      console.log('lock --->', refObject);
      // this.editor.history.save();
      // this.state.setActiveObject([refObject.id]);
      // 发布对象属性变化事件
      this.editor.emit('object:modified', { target: refObject, action: 'lock' });
    }
  };

  /**
   * Unlock active object
   */
  public unlock = (id?: string) => {
    let refObject: FabricObject | null | undefined = this.canvas.getActiveObject();
    if (id) {
      refObject = this.editor.objectsHandler.findOneById(id);
    }
    if (refObject) {
      if (refObject instanceof ActiveSelection || refObject instanceof Group) {
        refObject.getObjects().forEach(object => {
          object.set(unlockProps);
        });
      }
      refObject.set(unlockProps);
      this.canvas.requestRenderAll();
      // this.editor.history.save();
      // console.log('unlock ---> ', refObject);
      // this.state.setActiveObject([refObject.id]);
      // 发布对象属性变化事件
      this.editor.emit('object:modified', { target: refObject, action: 'unlock' });
    }
  };
}

export default LockHandler;
