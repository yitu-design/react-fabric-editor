import { CustomCanvas } from './canvas';
import EventManager from './event-manager';
import { EditorConfig, EditorState, defaultEditorConfig, PROPERTIES_TO_INCLUDE } from './common';
import { State } from './state';

import WorkareaHandler from './handlers/WorkareaHandler';
import ZoomHandler from './handlers/ZoomHandler';
import ObjectsHandler from './handlers/ObjectsHandler';
import EventHandler from './handlers/EventHandler';
import CustomHandler from './handlers/CustomHandler';
import LockHandler from './handlers/LockHandler';
import LayerHandler from './handlers/LayerHandler';
import AlignmentHandler from './handlers/AlignmentHandler';
import RendererHandler from './handlers/RendererHandler';
import HistoryHandler from './handlers/HistoryHandler';
import SceneHandler from './handlers/SceneHandler';
import ImageFiltersHandler from './handlers/ImageFiltersHandler';
import ImageCropHandler from './handlers/ImageCropHandler';
import HotkeyHandler from './handlers/HotkeyHandler';
import GuidelinesHandler from './handlers/GuidelinesHandler';
import ResizeHandler from './handlers/ResizeHandler';
import ImageStrokeHandler from './handlers/ImageStrokeHandler';
import InpaintHandler from './handlers/InpaintHandler';
import RulerHandler from './handlers/RulerHandler';

export class Editor extends EventManager {
  public canvasId: string; // 我们采用id的方式初始化
  public canvasContainer: HTMLElement; // 需要监听的父级容器，根据他的变化来变化canvas画布大小
  public state: EditorState;
  public config: EditorConfig;

  public customCanvas: CustomCanvas;

  public customHandler: CustomHandler;
  public workareaHandler: WorkareaHandler;
  public zoomHandler: ZoomHandler;
  public objectsHandler: ObjectsHandler;
  public eventHandler: EventHandler;
  public hotkeyHandler: HotkeyHandler;
  public lockHandler: LockHandler;
  public layerHandler: LayerHandler;
  public alignmentHandler: AlignmentHandler;
  public rendererHandler: RendererHandler;
  public historyHandler: HistoryHandler;
  public sceneHandler: SceneHandler;
  public imageFiltersHandler: ImageFiltersHandler;
  public imageCropHandler: ImageCropHandler;
  public guidelinesHandler: GuidelinesHandler;
  public resizeHandler: ResizeHandler;
  public imageStrokeHandler: ImageStrokeHandler;
  public inpaintHandler: InpaintHandler;
  public rulerHandler: RulerHandler;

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
    this.customHandler = new CustomHandler(options);
    this.workareaHandler = new WorkareaHandler(options);
    this.zoomHandler = new ZoomHandler(options);
    this.objectsHandler = new ObjectsHandler(options);
    this.eventHandler = new EventHandler(options);
    this.hotkeyHandler = new HotkeyHandler(options);
    this.lockHandler = new LockHandler(options);
    this.layerHandler = new LayerHandler(options);
    this.alignmentHandler = new AlignmentHandler(options);
    this.rendererHandler = new RendererHandler(options);
    this.historyHandler = new HistoryHandler(options);
    this.sceneHandler = new SceneHandler(options);
    this.imageFiltersHandler = new ImageFiltersHandler(options);
    this.imageCropHandler = new ImageCropHandler(options);
    this.guidelinesHandler = new GuidelinesHandler(options);
    this.resizeHandler = new ResizeHandler(options);
    this.imageStrokeHandler = new ImageStrokeHandler(options);
    this.inpaintHandler = new InpaintHandler(options);
    this.rulerHandler = new RulerHandler(options);

    // 默认启用图片轮廓描边自动模式
    // 所有添加到画布的图片，如果有 stroke 属性，会自动转为沿透明轮廓描边
    this.imageStrokeHandler.enableAutoMode();
  };

  public debug() {
    console.log({
      objects: this.customCanvas.canvas.getObjects(),
      json: this.customCanvas.canvas.toJSON(),
    });
  }

  public destroy() {
    this.hotkeyHandler.destroy();
    this.resizeHandler.destroy();
    this.customCanvas.destroy();
  }
}
