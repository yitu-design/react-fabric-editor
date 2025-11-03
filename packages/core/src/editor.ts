import { Canvas } from 'fabric';

export class Editor {
  public canvasId: string;
  public canvas: Canvas;
  public config: { id: string; size: { width: number; height: number } };

  constructor({ id, state, config }: { id: string; state: any; config: { size: { width: number; height: number } } }) {
    this.canvasId = id;

    this.config = {
      ...config,
      id,
    };
    this.initializeCanvas();
  }

  public initializeCanvas = () => {
    const canvas = new Canvas(this.canvasId, {
      backgroundColor: '#000000',
      fill: '#000000',
      preserveObjectStacking: true,
      fireRightClick: true,
      height: this.config.size.height,
      width: this.config.size.width,
    });
    this.canvas = canvas;
  };
}
