import * as fabric from 'fabric'; // v6
import { Editor } from './editor';
import { EditorConfig } from './interface';

export class CustomCanvas {
  private editor: Editor;
  public container: HTMLDivElement;
  public canvasContainer: HTMLDivElement;
  public canvasElement: HTMLCanvasElement;
  public canvas: fabric.Canvas;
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
    const canvas = new fabric.Canvas(this.canvasId, {
      preserveObjectStacking: true,
      fireRightClick: true,
      height: this.config.size.height,
      width: this.config.size.width,
    });
    canvas.backgroundColor = this.config.background;
    this.canvas = canvas;
    this.canvas.renderAll();
  };

  public destroy = () => {
    console.log('destroy customCanvas');
    // this.canvas.dispose()
    // this.dettachResizeObserver()
  };
}
