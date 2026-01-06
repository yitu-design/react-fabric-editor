import { EditorState } from './interface';

export class State implements EditorState {
  public activeObject: Array<string> = [];
  public objects: any[] = [];
  public zoomRatio = 1;
  public editor = null;
  public setActiveObject(ids: Array<string>) {
    this.activeObject = [...ids];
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
