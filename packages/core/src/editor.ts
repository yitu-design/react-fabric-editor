import { CustomCanvas } from './canvas';
import EventManager from './event-manager';
import { EditorConfig, EditorState } from './interface';
import { defaultEditorConfig, PROPERTIES_TO_INCLUDE } from './constants';
import { State } from './state';

import WorkareaHandlers from './handlers/WorkareaHandlers';
import ZoomHandlers from './handlers/ZoomHandlers';
import Personalization from './handlers/Personalization';

export class Editor extends EventManager {
  public canvasId: string;
  public state: EditorState;
  public config: EditorConfig;

  public customCanvas: CustomCanvas;

  public workareaHandlers: WorkareaHandlers;
  public zoomHandlers: ZoomHandlers;
  public personalization: Personalization;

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
    const canvas = new CustomCanvas({
      id: this.canvasId,
      config: this.config,
      editor: this,
    });
    this.customCanvas = canvas;
  };

  public initializeHandlers = () => {
    const options = {
      canvas: this.customCanvas.canvas, // fabric的实例
      editor: this, // 编辑器实例
      config: this.config, // 配置
      state: this.state, // 状态
    };

    this.workareaHandlers = new WorkareaHandlers(options);
    this.zoomHandlers = new ZoomHandlers(options);
    this.personalization = new Personalization(options);
  };

  public debug() {
    console.log({
      objects: this.customCanvas.canvas.getObjects(),
      json: this.customCanvas.canvas.toJSON(),
    });
  }

  public destroy() {
    this.customCanvas.destroy();
  }
}
