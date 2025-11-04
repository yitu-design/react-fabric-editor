import { Canvas as FabricCanvas } from 'fabric';
import { Editor } from './editor';

export class Canvas {
  private editor: Editor;
  public container: HTMLDivElement;
  public canvasContainer: HTMLDivElement;
  public canvasElement: HTMLCanvasElement;
  public canvas: FabricCanvas;
  constructor() {}
}
