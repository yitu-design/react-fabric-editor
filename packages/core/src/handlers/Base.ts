import type { Editor } from '../editor';
import { EditorConfig, EditorState, FabricCanvas, HandlersOptions } from '../common';

// 公共基础类
class Base {
  protected canvas: FabricCanvas;
  protected config: EditorConfig;
  protected editor: Editor;
  protected state: EditorState;
  constructor({ canvas, config, editor, state }: HandlersOptions) {
    this.canvas = canvas;
    this.config = config;
    this.editor = editor;
    this.state = state;
  }
}

export default Base;
