import { Canvas, FabricObject } from 'fabric';
import EventManager from './event-manager';
import { EditorConfig, EditorState } from './interface';
import { defaultEditorConfig } from './constants';
import State from './state';

export class Editor extends EventManager {
  public canvasId: string;
  public state: EditorState;
  public config: EditorConfig;

  public canvas: Canvas;

  constructor({ id, state, config }: { id: string; state: EditorState; config: Partial<EditorConfig> }) {
    super();
    this.state = state ? state : new State();
    this.config = {
      ...defaultEditorConfig,
      ...config,
      id,
    };
    this.canvasId = id;
    // 初始化画布
    this.initializeCanvas();
    // 初始化处理程序

    this.state.setEditor(this);
  }

  public initializeCanvas = () => {
    FabricObject.ownDefaults.borderColor = 'blue';
    FabricObject.ownDefaults.cornerColor = 'white';
    FabricObject.ownDefaults.cornerStrokeColor = '#c0c0c0';
    FabricObject.ownDefaults.borderOpacityWhenMoving = 1;
    FabricObject.ownDefaults.borderScaleFactor = 1;
    FabricObject.ownDefaults.cornerSize = 8;
    FabricObject.ownDefaults.cornerStyle = 'rect';
    FabricObject.ownDefaults.centeredScaling = false;
    FabricObject.ownDefaults.centeredRotation = true;
    FabricObject.ownDefaults.transparentCorners = false;

    const canvas = new Canvas(this.canvasId, {
      backgroundColor: this.config.background,
      selectionColor: 'rgba(52, 152, 219,0.1)',
      selectionBorderColor: 'rgba(52, 152, 219,1.0)',
      preserveObjectStacking: true, // 当选择画布中的对象时，让对象不在顶层。
      fireRightClick: true, // 启用右键，button的数字为3
      height: this.config.size.height,
      width: this.config.size.width,
    });
    this.canvas = canvas;
  };
}
