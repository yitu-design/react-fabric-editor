import { Editor } from '..';
import { EditorState } from '../interface';
import { HandlersOptions, FabricCanvas } from '../interface';
import { EditorConfig } from '../interface';

class BaseHandlers {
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

export default BaseHandlers;
