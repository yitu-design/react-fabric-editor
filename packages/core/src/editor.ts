// import { Canvas, FabricObject } from 'fabric';
import { Canvas } from './canvas';
import EventManager from './event-manager';
import { EditorConfig, EditorState } from './interface';
import { defaultEditorConfig } from './constants';
import { State } from './state';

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
    this.initializeCanvas();
    this.initializeHandlers();
    this.state.setEditor(this);
  }

  public initializeCanvas = () => {};

  public initializeHandlers = () => {};
}
