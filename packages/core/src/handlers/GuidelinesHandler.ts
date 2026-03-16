/**
 * 参考线处理类
 */
import Base from './Base';
import type { HandlersOptions, FabricCanvas } from '../interface';
import { Point } from 'fabric';

class GuidelinesHandler extends Base {
  public viewportTransform: number[] = [];
  public aligningLineOffset: any;
  public aligningLineMargin: any;
  public aligningLineWidth: any;
  public aligningLineColor: any;
  public ctx: CanvasRenderingContext2D;
  private _enabled: boolean = true;

  constructor(props: HandlersOptions) {
    super(props);
    this.initAligningGuidelines(this.canvas);
  }

  /** 禁用参考线（裁剪模式时调用） */
  disable() {
    this._enabled = false;
  }

  /** 启用参考线（裁剪完成/取消时调用） */
  enable() {
    this._enabled = true;
  }

  initAligningGuidelines(canvas: FabricCanvas) {
    const ctx = canvas.getSelectionContext();
    const aligningLineOffset = 0;
    const aligningLineMargin = 4;
    const aligningLineWidth = 1.2;
    const aligningLineColor = '#e056fd';

    /**
     * 获取对象在画布坐标系下的实际宽高
     * 使用 getScaledWidth/getScaledHeight 获取考虑 scaleX/scaleY 后的尺寸
     */
    function getObjectDimensions(obj: any): { width: number; height: number } {
      return {
        width: obj.getScaledWidth(),
        height: obj.getScaledHeight(),
      };
    }

    function drawVerticalLine(coords: { x: number; y1: number; y2: number }) {
      drawLine(coords.x + 0.5, coords.y1 > coords.y2 ? coords.y2 : coords.y1, coords.x + 0.5, coords.y2 > coords.y1 ? coords.y2 : coords.y1);
    }

    function drawHorizontalLine(coords: { x1: number; x2: number; y: number }) {
      drawLine(coords.x1 > coords.x2 ? coords.x2 : coords.x1, coords.y + 0.5, coords.x2 > coords.x1 ? coords.x2 : coords.x1, coords.y + 0.5);
    }

    /**
     * 绘制参考线
     * 坐标都是画布坐标系，需要通过 viewportTransform 转换为屏幕坐标
     */
    function drawLine(x1: number, y1: number, x2: number, y2: number) {
      const vt = canvas.viewportTransform;
      const zoom = canvas.getZoom();
      ctx.save();
      ctx.lineWidth = aligningLineWidth;
      ctx.strokeStyle = aligningLineColor;
      ctx.beginPath();
      ctx.moveTo(x1 * zoom + vt[4], y1 * zoom + vt[5]);
      ctx.lineTo(x2 * zoom + vt[4], y2 * zoom + vt[5]);
      ctx.stroke();
      ctx.restore();
    }

    function isInRange(value1: number, value2: number): boolean {
      return Math.abs(Math.round(value1) - Math.round(value2)) <= aligningLineMargin;
    }

    const verticalLines: Array<{ x: number; y1: number; y2: number }> = [];
    const horizontalLines: Array<{ x1: number; x2: number; y: number }> = [];

    const self = this;
    canvas.on('object:moving', function (e) {
      if (!self._enabled) return;
      const activeObject = e.target;
      if (!activeObject) return;

      const canvasObjects = canvas.getObjects();
      const activeObjectCenter = activeObject.getCenterPoint();
      const activeObjectLeft = activeObjectCenter.x;
      const activeObjectTop = activeObjectCenter.y;
      const activeObjectDimensions = getObjectDimensions(activeObject);
      const activeObjectWidth = activeObjectDimensions.width;
      const activeObjectHeight = activeObjectDimensions.height;

      let horizontalInTheRange = false;
      let verticalInTheRange = false;

      for (let i = canvasObjects.length; i--; ) {
        // 跳过自身（但不跳过 workarea，允许对齐到工作区边缘）
        if (canvasObjects[i] === activeObject) continue;

        const objectCenter = canvasObjects[i].getCenterPoint();
        const objectLeft = objectCenter.x;
        const objectTop = objectCenter.y;
        const objectDimensions = getObjectDimensions(canvasObjects[i]);
        const objectWidth = objectDimensions.width;
        const objectHeight = objectDimensions.height;

        const isWorkarea = canvasObjects[i].id === 'workarea';

        // snap by the vertical center line (垂直中心线)
        if (isInRange(objectLeft, activeObjectLeft)) {
          verticalInTheRange = true;
          if (isWorkarea) {
            verticalLines.push({ x: objectLeft, y1: -5000, y2: 5000 });
          } else {
            verticalLines.push({
              x: objectLeft,
              y1: objectTop < activeObjectTop ? objectTop - objectHeight / 2 - aligningLineOffset : objectTop + objectHeight / 2 + aligningLineOffset,
              y2:
                activeObjectTop > objectTop
                  ? activeObjectTop + activeObjectHeight / 2 + aligningLineOffset
                  : activeObjectTop - activeObjectHeight / 2 - aligningLineOffset,
            });
          }
          activeObject.setPositionByOrigin(new Point(objectLeft, activeObjectTop), 'center', 'center');
        }

        // snap by the left edge (左边缘)
        if (isInRange(objectLeft - objectWidth / 2, activeObjectLeft - activeObjectWidth / 2)) {
          verticalInTheRange = true;
          const snapX = objectLeft - objectWidth / 2;
          if (isWorkarea) {
            verticalLines.push({ x: snapX, y1: -5000, y2: 5000 });
          } else {
            verticalLines.push({
              x: snapX,
              y1: objectTop < activeObjectTop ? objectTop - objectHeight / 2 - aligningLineOffset : objectTop + objectHeight / 2 + aligningLineOffset,
              y2:
                activeObjectTop > objectTop
                  ? activeObjectTop + activeObjectHeight / 2 + aligningLineOffset
                  : activeObjectTop - activeObjectHeight / 2 - aligningLineOffset,
            });
          }
          activeObject.setPositionByOrigin(new Point(snapX + activeObjectWidth / 2, activeObjectTop), 'center', 'center');
        }

        // snap by the right edge (右边缘)
        if (isInRange(objectLeft + objectWidth / 2, activeObjectLeft + activeObjectWidth / 2)) {
          verticalInTheRange = true;
          const snapX = objectLeft + objectWidth / 2;
          if (isWorkarea) {
            verticalLines.push({ x: snapX, y1: -5000, y2: 5000 });
          } else {
            verticalLines.push({
              x: snapX,
              y1: objectTop < activeObjectTop ? objectTop - objectHeight / 2 - aligningLineOffset : objectTop + objectHeight / 2 + aligningLineOffset,
              y2:
                activeObjectTop > objectTop
                  ? activeObjectTop + activeObjectHeight / 2 + aligningLineOffset
                  : activeObjectTop - activeObjectHeight / 2 - aligningLineOffset,
            });
          }
          activeObject.setPositionByOrigin(new Point(snapX - activeObjectWidth / 2, activeObjectTop), 'center', 'center');
        }

        // snap by the horizontal center line (水平中心线)
        if (isInRange(objectTop, activeObjectTop)) {
          horizontalInTheRange = true;
          if (isWorkarea) {
            horizontalLines.push({ y: objectTop, x1: -5000, x2: 5000 });
          } else {
            horizontalLines.push({
              y: objectTop,
              x1:
                objectLeft < activeObjectLeft ? objectLeft - objectWidth / 2 - aligningLineOffset : objectLeft + objectWidth / 2 + aligningLineOffset,
              x2:
                activeObjectLeft > objectLeft
                  ? activeObjectLeft + activeObjectWidth / 2 + aligningLineOffset
                  : activeObjectLeft - activeObjectWidth / 2 - aligningLineOffset,
            });
          }
          activeObject.setPositionByOrigin(new Point(activeObjectLeft, objectTop), 'center', 'center');
        }

        // snap by the top edge (上边缘)
        if (isInRange(objectTop - objectHeight / 2, activeObjectTop - activeObjectHeight / 2)) {
          horizontalInTheRange = true;
          const snapY = objectTop - objectHeight / 2;
          if (isWorkarea) {
            horizontalLines.push({ y: snapY, x1: -5000, x2: 5000 });
          } else {
            horizontalLines.push({
              y: snapY,
              x1:
                objectLeft < activeObjectLeft ? objectLeft - objectWidth / 2 - aligningLineOffset : objectLeft + objectWidth / 2 + aligningLineOffset,
              x2:
                activeObjectLeft > objectLeft
                  ? activeObjectLeft + activeObjectWidth / 2 + aligningLineOffset
                  : activeObjectLeft - activeObjectWidth / 2 - aligningLineOffset,
            });
          }
          activeObject.setPositionByOrigin(new Point(activeObjectLeft, snapY + activeObjectHeight / 2), 'center', 'center');
        }

        // snap by the bottom edge (下边缘)
        if (isInRange(objectTop + objectHeight / 2, activeObjectTop + activeObjectHeight / 2)) {
          horizontalInTheRange = true;
          const snapY = objectTop + objectHeight / 2;
          if (isWorkarea) {
            horizontalLines.push({ y: snapY, x1: -5000, x2: 5000 });
          } else {
            horizontalLines.push({
              y: snapY,
              x1:
                objectLeft < activeObjectLeft ? objectLeft - objectWidth / 2 - aligningLineOffset : objectLeft + objectWidth / 2 + aligningLineOffset,
              x2:
                activeObjectLeft > objectLeft
                  ? activeObjectLeft + activeObjectWidth / 2 + aligningLineOffset
                  : activeObjectLeft - activeObjectWidth / 2 - aligningLineOffset,
            });
          }
          activeObject.setPositionByOrigin(new Point(activeObjectLeft, snapY - activeObjectHeight / 2), 'center', 'center');
        }
      }

      if (!horizontalInTheRange) {
        horizontalLines.length = 0;
      }

      if (!verticalInTheRange) {
        verticalLines.length = 0;
      }
    });

    canvas.on('before:render', function () {
      canvas.clearContext(canvas.contextTop);
    });

    canvas.on('after:render', function () {
      for (let i = verticalLines.length; i--; ) {
        drawVerticalLine(verticalLines[i]);
      }
      for (let i = horizontalLines.length; i--; ) {
        drawHorizontalLine(horizontalLines[i]);
      }

      verticalLines.length = horizontalLines.length = 0;
    });

    canvas.on('mouse:up', function () {
      verticalLines.length = horizontalLines.length = 0;
      canvas.renderAll();
    });
  }
}

export default GuidelinesHandler;
