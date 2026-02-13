import Base from './Base';
import { Point, util } from 'fabric';
import type { TEvent } from 'fabric';

class ZoomHandler extends Base {
  private minZoom = 0.1;
  private maxZoom = 3;
  private stepNum = 1.2;

  /**
   * 缩小
   * @param event
   */
  zoomIn(event?: TEvent<WheelEvent>) {
    let zoomRatio = this.canvas.getZoom();
    if (event) {
      const delta = event.e.deltaY;
      zoomRatio *= 0.999 ** delta;
    } else {
      zoomRatio /= this.stepNum;
    }

    if (zoomRatio <= this.minZoom) {
      zoomRatio = this.minZoom;
    }
    const center = this.canvas.getCenter();
    this.zoomToPoint(new Point(center.left, center.top), zoomRatio);

    this.centerViewport();

    // UI相关的
    this.state.setZoomRatio(zoomRatio);
  }

  /**
   * 放大
   * @param event
   */
  zoomOut(event?: TEvent<WheelEvent>) {
    let zoomRatio = this.canvas.getZoom();
    if (event) {
      const delta = event.e.deltaY;
      zoomRatio *= 0.999 ** delta;
    } else {
      zoomRatio *= this.stepNum;
    }

    if (zoomRatio >= this.maxZoom) {
      zoomRatio = this.maxZoom;
    }

    const center = this.canvas.getCenter();
    this.zoomToPoint(new Point(center.left, center.top), zoomRatio);

    this.centerViewport();

    this.state.setZoomRatio(zoomRatio);
  }

  zoomToOne() {
    const center = this.canvas.getCenter();
    this.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    this.zoomToPoint(new Point(center.left, center.top), 1);
    this.state.setZoomRatio(1);
  }

  zoomToFit() {
    const zoomFitRatio = this.editor.workareaHandler.fitRatio;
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

  /**
   * 返回画布可以显示的最大值
   */
  getScaleMax() {
    const workBg = this.editor.workareaHandler.getWorkarea();
    if (!workBg) {
      return 1;
    }

    const canvasWidth = this.canvas.getWidth();
    const canvasHeight = this.canvas.getHeight();

    const containerRatio = canvasWidth / canvasHeight;
    const imageRatio = workBg.width / workBg.height;

    if (imageRatio > containerRatio) {
      // 图片的宽高比大于容器的宽高比，按照宽度缩放
      return canvasWidth / workBg.width;
    }

    // 图片的宽高比小于或等于容器的宽高比，按照高度缩放
    return canvasHeight / workBg.height;
  }

  /**
   * 所有内容都可以在画布中显示时，将所有内容居中
   */
  centerViewport() {
    const zoom = this.canvas.getZoom();
    const maxZoom = this.getScaleMax();

    if (zoom <= maxZoom) {
      const canvas = this.canvas;
      const canvasWidth = canvas.getWidth();
      const canvasHeight = canvas.getHeight();
      const workarea = this.editor.workareaHandler.getWorkarea();
      if (!workarea) return;

      // workarea 的实际尺寸（考虑缩放）
      const workareaWidth = workarea.width! * workarea.scaleX! * zoom;
      const workareaHeight = workarea.height! * workarea.scaleY! * zoom;

      // 计算 viewportTransform 的平移值，使 workarea 中心对齐 canvas 中心
      // workarea 左上角在 canvas 中的目标位置 = canvas 中心 - workarea 尺寸的一半
      const targetLeft = (canvasWidth - workareaWidth) / 2;
      const targetTop = (canvasHeight - workareaHeight) / 2;

      // viewportTransform[4] = targetLeft - workarea.left * zoom
      // viewportTransform[5] = targetTop - workarea.top * zoom
      const viewportTransform = this.canvas.viewportTransform;
      viewportTransform[4] = targetLeft - workarea.left! * zoom;
      viewportTransform[5] = targetTop - workarea.top! * zoom;
      this.canvas.setViewportTransform(viewportTransform);

      this.canvas.renderAll();
    }
  }

  /**
   * 判断内容是否超出视窗范围
   */
  get isOutsideViewport() {
    const workarea = this.editor.workareaHandler.workarea;
    if (!workarea) return false;

    // const canvas = this.canvas;

    // 获取元素的位置（画布坐标）
    let elementLeft = workarea.left;
    let elementTop = workarea.top;
    const elementWidth = workarea.width * workarea.scaleX;
    const elementHeight = workarea.height * workarea.scaleY;

    // 如果 originX 和 originY 为 center，需要调整元素的位置
    if (workarea.originX === 'center') {
      elementLeft -= elementWidth / 2;
    }

    if (workarea.originY === 'center') {
      elementTop -= elementHeight / 2;
    }

    // 计算元素的四个点的位置
    const elementRight = elementLeft + elementWidth;
    const elementBottom = elementTop + elementHeight;

    // 将画布坐标转换为屏幕坐标
    const viewportTransform = this.canvas.viewportTransform;
    const topLeft = new Point(elementLeft, elementTop);
    const topRight = new Point(elementRight, elementTop);
    const bottomLeft = new Point(elementLeft, elementBottom);
    const bottomRight = new Point(elementRight, elementBottom);
    const screenTopLeft = new Point(topLeft.x, topLeft.y).transform(viewportTransform);
    const screenTopRight = new Point(topRight.x, topRight.y).transform(viewportTransform);
    const screenBottomLeft = new Point(bottomLeft.x, bottomLeft.y).transform(viewportTransform);
    const screenBottomRight = new Point(bottomRight.x, bottomRight.y).transform(viewportTransform);

    // 获取画布宽度和高度
    const canvasWidth = this.canvas.getWidth();
    const canvasHeight = this.canvas.getHeight();

    // 判断元素的四个点是否在画布内
    function isPointInsideCanvas(point: Point) {
      return point.x >= 0 && point.x <= canvasWidth && point.y >= 0 && point.y <= canvasHeight;
    }

    if (
      !isPointInsideCanvas(screenTopLeft) ||
      !isPointInsideCanvas(screenTopRight) ||
      !isPointInsideCanvas(screenBottomLeft) ||
      !isPointInsideCanvas(screenBottomRight)
    ) {
      return true;
    }

    return false;
  }
}

export default ZoomHandler;
