import { FabricObject, TPointerEventInfo, TPointerEvent, util, Path, Point } from 'fabric';

export function containsPoint(pointer: { x: number; y: number }, points: Array<{ x: number; y: number }>) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const xi = points[i].x;
    const yi = points[i].y;
    const xj = points[j].x;
    const yj = points[j].y;
    const intersect = yi > pointer.y !== yj > pointer.y && pointer.x < ((xj - xi) * (pointer.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// interface CroppableImage extends FabricImage {
//   isCropping?: boolean;
//   cropKey?: string;
//   cropPath?: string;
//   cropLinesColor?: string;
//   cropBorderColor?: string;
//   cropBorderScaleFactor?: number;
//   cropCornerStyle?: string;
//   cropDarkLayer?: string;
//   croppingBeforeVals?: string[];
// }

export function isolateObjectForEdit(context: FabricObject) {
  const { canvas } = context;
  if (!canvas) return;
  context.hoverCursor = FabricObject.prototype.hoverCursor;
  canvas.requestRenderAll();
  const deselect = context.onDeselect;
  context.onDeselect = (...args: any) => {
    deselect.call(context, ...args);
    return true;
  };
}

export function unisolateObjectForEdit(context: FabricObject) {
  const { canvas } = context;
  if (!canvas) return;
  canvas.requestRenderAll();
  const deselect = context.onDeselect;
  context.onDeselect = (...args: any) => {
    deselect.call(context, ...args);
    return false;
  };
}

export function canvasMouseUp() {
  // @ts-ignore
  delete this.__targetlessCanvasDrag;
  // @ts-ignore
  this.defaultCursor = this.__defaultCursor;
  // @ts-ignore
  delete this.__defaultCursor;
}

export function canvasMouseDown(e: TPointerEventInfo<TPointerEvent>) {
  const target = e.target;
  // @ts-ignore
  const activeObject = this.getActiveObject();
  if (!activeObject) return;

  if ((!target || activeObject.id !== target.id) && activeObject.isCropping) {
    const { tlS, trS, blS, brS } = activeObject.oCoords;
    const vs = [
      { x: tlS.x, y: tlS.y },
      { x: trS.x, y: trS.y },
      { x: brS.x, y: brS.y },
      { x: blS.x, y: blS.y },
    ];
    if (activeObject.__corner) return;
    const pointer = activeObject.canvas.getPointer(e, true);
    const checkClickInside = containsPoint(pointer, vs);
    if (checkClickInside) {
      activeObject.resetCropModeAnchors();
      activeObject.canvas.__targetlessCanvasDrag = true;
      activeObject.canvas.__defaultCursor = activeObject.canvas.defaultCursor;
      activeObject.canvas.defaultCursor = 'move';
      activeObject.canvas.selectable = false;
      activeObject.canvas.evented = false;
      return;
    }
    if (activeObject.cropPath) {
      const clipPath = new Path(activeObject.cropPath);
      // clipPath.set({left: -clipPath.width/2, top: -clipPath.height/2})
      activeObject.set({ clipPath, width: clipPath.width, height: clipPath.height });
    }
    activeObject.onDeselectEvent();
    activeObject.isCropping = false;
    activeObject.canvas.defaultCursor = 'default';
    activeObject.canvas.renderAll();
  }
}

export function canvasMouseMove({ e }: TPointerEventInfo<MouseEvent>) {
  // @ts-ignore
  const activeObject = this.getActiveObject() as Image;
  if (!activeObject || !activeObject.canvas?.__targetlessCanvasDrag || e.type !== 'mousemove' || !activeObject) {
    return;
  }
  const point = new Point(e.movementX, e.movementY);
  const objM = activeObject.calcTransformMatrix();
  const canvasM = activeObject.canvas.viewportTransform;
  const totalM = util.invertTransform(util.multiplyTransformMatrices(canvasM, objM));
  totalM[4] = 0;
  totalM[5] = 0;
  const transformedMovement = point.transform(totalM);
  activeObject.cropX -= transformedMovement.x;
  activeObject.cropY -= transformedMovement.y;
  activeObject.fire('moving');
  activeObject.canvas.requestRenderAll();
}
