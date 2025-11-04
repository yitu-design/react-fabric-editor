// import { Canvas, FabricObject } from 'fabric';
import { Canvas } from './canvas';
import EventManager from './event-manager';
import { EditorConfig, EditorState } from './interface';
import { defaultEditorConfig, PROPERTIES_TO_INCLUDE } from './constants';
import { State } from './state';

import WorkareaHandlers from './handlers/WorkareaHandlers';
import ZoomHandlers from './handlers/ZoomHandlers';

export class Editor extends EventManager {
  public canvasId: string;
  public state: EditorState;
  public config: EditorConfig;

  public canvas: Canvas;
  public workareaHandlers: WorkareaHandlers;
  public zoomHandlers: ZoomHandlers;

  constructor({ id, state, config }: { id: string; state: EditorState; config: Partial<EditorConfig> }) {
    super();
    this.state = state ? state : new State();
    this.config = {
      ...defaultEditorConfig,
      ...config,
      id,
    };
    this.canvasId = id;
    this.initializeCanvas();
    this.initializeHandlers();
    this.state.setEditor(this);
  }

  public initializeCanvas = () => {
    const canvas = new Canvas({
      id: this.canvasId,
      config: this.config,
      editor: this,
    });
    this.canvas = canvas;
  };

  public initializeHandlers = () => {
    const options = {
      canvas: this.canvas.canvas,
      editor: this,
      config: this.config,
      state: this.state,
    };

    this.workareaHandlers = new WorkareaHandlers(options);
    this.zoomHandlers = new ZoomHandlers(options);
  };

  public debug() {
    console.log({
      objects: this.canvas.canvas.getObjects(),
      json: this.canvas.canvas.toJSON(),
    });
  }

  public destroy() {
    this.canvas.destroy();
  }
}
