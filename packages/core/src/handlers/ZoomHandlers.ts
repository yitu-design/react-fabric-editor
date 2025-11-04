import BaseHandlers from './BaseHandlers';
import { Point } from 'fabric';

class ZoomHandlers extends BaseHandlers {
  /**
   * 当前视窗设置为最佳视角
   */
  zoomToFit() {
    const zoomFitRatio = this.editor.workareaHandlers.fitRatio;
    console.log('zoomFitRatio ---> ', zoomFitRatio);
    const center = this.canvas.getCenter();
    this.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    this.zoomToPoint(new Point(center.left, center.top), zoomFitRatio * 0.8);
    // this.state.setZoomRatio(zoomFitRatio);
  }

  zoomToPoint(point: Point, zoom: number) {
    const minZoom = 10;
    const maxZoom = 300;
    let zoomRatio = zoom;
    if (zoom <= minZoom / 100) {
      zoomRatio = minZoom / 100;
    } else if (zoom >= maxZoom / 100) {
      zoomRatio = maxZoom / 100;
    }
    this.canvas.zoomToPoint(point, zoomRatio);
    // this.state.setZoomRatio(zoomRatio)
  }
}

export default ZoomHandlers;
