import { FabricObject, ActiveSelection } from 'fabric';
import Base from './Base';

class AlignmentHandler extends Base {
  /**
   * Moves an object to the top of the frame. If multiple objects are selected,
   * will move all objects to the top of the selection.
   */
  public alignTop = (id?: string) => {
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
        // 这里不要去设置 setActiveObject 只能传入字符串数组
        // this.state.setActiveObject(selection.toJSON());
      } else {
        const currentObject = refObject;
        currentObject.set({
          top: workarea?.top,
        });
        currentObject.setCoords();
      }
      this.canvas.requestRenderAll();
    }
  };

  /**
   * Moves an object to the middle of the frame. If multiple objects are selected,
   * will move all objects to the middle of the selection.
   */
  public alignMiddle = (id?: string) => {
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
        }) as FabricObject;
        this.canvas.setActiveObject(selection);
        // this.state.setActiveObject(selection);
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
    }
  };

  /**
   * Moves an object to the bottom of the frame. If multiple objects are selected,
   * will move all objects to the bottom of the selection.
   */
  public alignBottom = (id?: string) => {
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
        // this.state.setActiveObject(selection);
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
    }
  };
}

export default AlignmentHandler;
