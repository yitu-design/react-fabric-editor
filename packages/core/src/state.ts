import { EditorState } from './interface';

export class State implements EditorState {
  public activeObject: any[] = [];
  public objects: any[] = [];
  public zoomRatio = 1;
  public editor = null;
  public setActiveObject(o: any[]) {
    this.activeObject = [...o];
  }
  public setObjects(o: any[]) {
    this.objects = [...o];
  }
  public setZoomRatio(o: any) {
    this.zoomRatio = o;
  }
  public setEditor(o: any) {
    this.editor = o;
  }
}
