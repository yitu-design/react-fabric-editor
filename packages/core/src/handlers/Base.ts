import type { Canvas } from 'fabric';
import type EventManager from '../event-manager';
import type GuidelinesHandler from './GuidelinesHandler';
import type InpaintHandler from './InpaintHandler';
import type ResizeHandler from './ResizeHandler';
import type RulerHandler from './RulerHandler';
import type WorkareaHandler from './WorkareaHandler';

/** 当前画布上已安装的 Handler，未安装对应插件时为空 */
export interface FabricHandlers {
  workareaHandler?: WorkareaHandler;
  resizeHandler?: ResizeHandler;
  rulerHandler?: RulerHandler;
  guidelinesHandler?: GuidelinesHandler;
  inpaintHandler?: InpaintHandler;
}

/** Handler 之间的协作入口 */
export interface HandlerHost extends Pick<EventManager, 'on' | 'off' | 'emit'> {
  readonly canvasContainer: HTMLElement;
  readonly workareaHandler?: WorkareaHandler;
}

export interface HandlersOptions {
  canvas: Canvas;
  editor: HandlerHost;
}

class Base {
  protected canvas: Canvas;
  protected editor: HandlerHost;
  constructor({ canvas, editor }: HandlersOptions) {
    this.canvas = canvas;
    this.editor = editor;
  }
}

export default Base;
