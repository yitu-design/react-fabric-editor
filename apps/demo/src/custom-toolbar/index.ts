export { TextAiWrite } from './text-ai-write';
export { ImageRemoveBackground } from './image-remove-background';
export { ImageEraserPen } from './image-eraser-pen';

import { TextAiWrite } from './text-ai-write';
import { ImageRemoveBackground } from './image-remove-background';
import { ImageEraserPen } from './image-eraser-pen';

/** 传给 <Toolbar components={...} /> 的业务工具栏扩展 */
export const toolbarComponents = {
  TextAiWrite,
  ImageRemoveBackground,
  ImageEraserPen,
};
