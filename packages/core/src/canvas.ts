import * as fabric from 'fabric'; // v6
import { Editor } from './editor';
import { EditorConfig } from './interface';

export class CustomCanvas {
  private editor: Editor;
  public container: HTMLElement;
  public canvas: fabric.Canvas;
  public canvasId: string;
  private options = {
    width: 0,
    height: 0,
  };
  private config: EditorConfig;

  constructor({ config, editor, id, container }: { config: EditorConfig; editor: Editor; id: string; container: HTMLElement }) {
    this.config = config;
    this.editor = editor;
    this.canvasId = id;
    this.container = container;
    this.initialize();
  }

  public initialize = () => {
    const canvas = new fabric.Canvas(this.canvasId, {
      preserveObjectStacking: true,
      fireRightClick: true,
      controlsAboveOverlay: true,
      height: this.config.size.height,
      width: this.config.size.width,
    });

    this.options.width = this.config.size.width;
    this.options.height = this.config.size.height;

    // 因为workarea会裁剪掉canvas，所以不需要设置背景色，设置了也看不见
    // canvas.backgroundColor = this.config.background || '#ecf0f1';
    this.canvas = canvas;
    // this.canvas.renderAll();
  };

  public destroy = () => {
    this.canvas.dispose();
    // 画布的监听也要取消
    this.editor.workareaHandler.destroy();
    // this.dettachResizeObserver();
  };

  public resize({ width, height }: any) {}

  public getBoundingClientRect() {}

  public requestRenderAll() {
    this.canvas.requestRenderAll();
  }

  public get backgroundColor() {
    return this.canvas.backgroundColor;
  }

  public setBackgroundColor(color: string) {}
}
