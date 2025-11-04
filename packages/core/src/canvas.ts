import { Canvas as FabricCanvas } from 'fabric';
import { Editor } from './editor';
import { EditorConfig } from './interface';

export class Canvas {
  private editor: Editor;
  public container: HTMLDivElement;
  public canvasContainer: HTMLDivElement;
  public canvasElement: HTMLCanvasElement;
  public canvas: FabricCanvas;
  public canvasId: string;
  private options = {
    width: 0,
    height: 0,
  };
  private config: EditorConfig;

  constructor({ config, editor, id }: { config: EditorConfig; editor: Editor; id: string }) {
    this.config = config;
    this.editor = editor;
    this.canvasId = id;
    this.initialize();
  }
  public initialize = () => {
    const canvas = new FabricCanvas(this.canvasId, {
      // backgroundColor: this.config.background,
      preserveObjectStacking: true,
      fireRightClick: true,
      height: this.config.size.height,
      width: this.config.size.width,
    });
    canvas.backgroundColor = this.config.background;
    canvas.renderAll();
    this.canvas = canvas;
  };

  public destroy = () => {
    // this.canvas.dispose()
    // this.dettachResizeObserver()
  };
}
