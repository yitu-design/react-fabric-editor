import { EditorState } from './interface';

export default class State implements EditorState {
  public activeObject = null;
  public objects = [];
  public zoomRatio = 1;
  public editor = null;
  public setActiveObject(o: any) {
    this.activeObject = o;
  }
  public setObjects(o: any) {
    this.objects = o;
  }
  public setZoomRatio(o: any) {
    this.zoomRatio = o;
  }
  public setEditor(o: any) {
    this.editor = o;
  }
}
