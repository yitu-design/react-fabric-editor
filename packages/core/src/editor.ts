import { Canvas } from 'fabric';
import EventManager from './event-manager';

export class Editor extends EventManager {
  public canvasId: string;
  public canvas: Canvas;
  public config: { id: string; size: { width: number; height: number } };

  constructor({ id, state, config }: { id: string; state: any; config: { size: { width: number; height: number } } }) {
    super();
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
