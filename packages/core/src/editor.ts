import { CustomCanvas } from './canvas';
import EventManager from './event-manager';
import { EditorConfig, EditorState } from './interface';
import { defaultEditorConfig, PROPERTIES_TO_INCLUDE } from './constants';
import { State } from './state';

import WorkareaHandlers from './handlers/WorkareaHandlers';
import ZoomHandlers from './handlers/ZoomHandlers';
import ObjectsHandlers from './handlers/ObjectsHandlers';
import EventHandlers from './handlers/EventHandlers';
import Personalization from './handlers/Personalization';

export class Editor extends EventManager {
  public canvasId: string; // 我们采用id的方式初始化
  public canvasContainer: HTMLElement; // 需要监听的父级容器，根据他的变化来变化canvas画布大小
  public state: EditorState;
  public config: EditorConfig;

  public customCanvas: CustomCanvas;
  public personalization: Personalization;

  public workareaHandlers: WorkareaHandlers;
  public zoomHandlers: ZoomHandlers;
  public objectsHandlers: ObjectsHandlers;
  public eventHandlers: EventHandlers;

  constructor({ id, state, config, container }: { id: string; container: HTMLElement; config: Partial<EditorConfig>; state?: EditorState }) {
    super();
    this.state = state ? state : new State();
    this.config = {
      ...defaultEditorConfig,
      ...config,
      id,
    };
    this.canvasId = id;
    this.canvasContainer = container;
    this.initializeCanvas();
    this.initializeHandlers();
    this.state.setEditor(this);
  }

  public initializeCanvas = () => {
    const canvas = new CustomCanvas({
      id: this.canvasId,
      config: this.config,
      editor: this,
      container: this.canvasContainer,
    });
    this.customCanvas = canvas;
  };

  public initializeHandlers = () => {
    const options = {
      canvas: this.customCanvas.canvas, // fabric的实例
      editor: this, // 编辑器实例
      config: this.config, // 配置
      state: this.state, // 状态，这个是需要外部来实现的类
    };

    this.workareaHandlers = new WorkareaHandlers(options);
    this.zoomHandlers = new ZoomHandlers(options);
    this.personalization = new Personalization(options);
    this.objectsHandlers = new ObjectsHandlers(options);
    this.eventHandlers = new EventHandlers(options);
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
