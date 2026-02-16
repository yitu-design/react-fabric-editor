import { FabricObject, ActiveSelection, Group, Textbox } from 'fabric';
import Base from './Base';
import { HandlersOptions } from '../interface';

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
  constructor(props: HandlersOptions) {
    super(props);
    this.init();
  }

  init() {
    // 监听框选事件，过滤掉锁定的元素
    this.canvas.on('selection:created', () => {
      this.filterLockedFromSelection();
    });

    this.canvas.on('selection:updated', () => {
      this.filterLockedFromSelection();
    });
  }

  /**
   * 从当前选区中移除锁定的元素
   */
  private filterLockedFromSelection = () => {
    const activeObject = this.canvas.getActiveObject();
    if (activeObject instanceof ActiveSelection) {
      const objects = activeObject.getObjects();
      const unlockedObjects = objects.filter(obj => !obj.lockMovementX);

      if (unlockedObjects.length !== objects.length) {
        this.canvas.discardActiveObject();

        if (unlockedObjects.length === 0) {
          // 全是锁定的，不选中任何元素
        } else if (unlockedObjects.length === 1) {
          // 只剩一个，直接选中
          this.canvas.setActiveObject(unlockedObjects[0]);
        } else {
          // 多个未锁定元素，创建新选区
          const newSelection = new ActiveSelection(unlockedObjects, {
            canvas: this.canvas,
          });
          this.canvas.setActiveObject(newSelection);
        }
        this.canvas.requestRenderAll();
      }
    }
  };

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
      this.editor.historyHandler.save('lock');
      this.editor.objectsHandler.updateContextObjects();

      this.editor.emit('object:modified', { target: refObject, action: 'lock' }); // 触发聚焦对象的刷新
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
      this.editor.historyHandler.save('unlock');
      this.editor.objectsHandler.updateContextObjects();

      this.editor.emit('object:modified', { target: refObject, action: 'unlock' }); // 触发聚焦对象的刷新
    }
  };
}

export default LockHandler;
