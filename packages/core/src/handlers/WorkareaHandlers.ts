import BaseHandlers from './BaseHandlers';
import { HandlersOptions } from '../interface';
import { Rect } from 'fabric';

class WorkareaHandlers extends BaseHandlers {
  public workarea: Rect;
  constructor(props: HandlersOptions) {
    super(props);
    this.initialize();
  }

  public initialize = () => {
    console.log('WorkareaHandlers ---> ');
    const workarea = new Rect({
      fill: 'rgba(255,255,255,1)',
      width: 300,
      height: 150,
      id: 'workarea',
      strokeWidth: 0,
      name: 'workarea',
    });
    workarea.set('selectable', false);
    workarea.set('hasControls', false);
    workarea.hoverCursor = 'default';
    this.canvas.add(workarea);

    this.canvas.renderAll();

    this.workarea = workarea;
  };
}

export default WorkareaHandlers;
