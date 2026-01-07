import { FabricObject, ActiveSelection, Group, Textbox } from 'fabric';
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

const setLockState = (object: FabricObject, isLock: boolean) => {
  object.set(isLock ? lockProps : unlockProps);
  // 文本类型需要额外禁用编辑
  if (object instanceof Textbox) {
    object.set({ editable: !isLock });
  }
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
          setLockState(object, true);
        });
      }
      setLockState(refObject, true);
      this.canvas.requestRenderAll();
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
          setLockState(object, false);
        });
      }
      setLockState(refObject, false);
      this.canvas.requestRenderAll();
      this.editor.emit('object:modified', { target: refObject, action: 'unlock' });
    }
  };
}

export default LockHandler;
