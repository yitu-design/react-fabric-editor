import Base from './Base';
import { Point } from 'fabric';

class ZoomHandlers extends Base {
  private minZoom = 0.1;
  private maxZoom = 3;
  zoomIn() {
    let zoomRatio = this.canvas.getZoom();
    zoomRatio += 0.05;
    if (zoomRatio >= this.maxZoom) {
      zoomRatio = this.maxZoom;
    }
    const center = this.canvas.getCenter();
    this.zoomToPoint(new Point(center.left, center.top), zoomRatio);
    this.state.setZoomRatio(zoomRatio);
  }

  zoomOut() {
    let zoomRatio = this.canvas.getZoom();
    zoomRatio -= 0.05;

    if (zoomRatio <= this.minZoom) {
      zoomRatio = this.minZoom;
    }

    const center = this.canvas.getCenter();
    this.zoomToPoint(new Point(center.left, center.top), zoomRatio);
    this.state.setZoomRatio(zoomRatio);
  }

  zoomToOne() {
    const center = this.canvas.getCenter();
    this.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    this.zoomToPoint(new Point(center.left, center.top), 1);
    this.state.setZoomRatio(1);
  }

  zoomToFit() {
    const zoomFitRatio = this.editor.workareaHandlers.fitRatio;
    const center = this.canvas.getCenter();
    this.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    this.zoomToPoint(new Point(center.left, center.top), zoomFitRatio);
    this.state.setZoomRatio(zoomFitRatio);
  }

  zoomToRatio(zoomRatio: number) {
    const center = this.canvas.getCenter();
    this.zoomToPoint(new Point(center.left, center.top), zoomRatio);
    this.state.setZoomRatio(zoomRatio);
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
    this.state.setZoomRatio(zoomRatio);
  }

  isOutsideViewport() {
    const workarea = this.editor.workareaHandlers.workarea;
    if (!workarea) return false;
  }
}

export default ZoomHandlers;
