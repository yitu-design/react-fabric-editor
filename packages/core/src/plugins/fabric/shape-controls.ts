import { FabricImage, Polygon, Rect, type FabricObject } from 'fabric';
import { getStarInnerRatio, getStarPoints } from '../../models/shapes';
import { defineFabricPlugin } from '../../renderer/fabric/fabric-plugin';
import { createImageClipPath } from '../../renderer/fabric/image-mask';
import { PARAM_ACTION, createParamControl } from '../../renderer/fabric/param-control';

/** 圆角控制点到角的最小屏幕距离，避免与缩放控制点重叠 */
const MIN_INSET = 16;
/** 图形在屏幕上小于此尺寸时隐藏参数控制点 */
const MIN_SIZE = 48;

/**
 * 图形参数控制点：矩形/图片圆角、星形内径。
 * 拖动时只改画布对象，松手后以命令写回文档，一次拖动产生一条历史。
 */
export const createShapeControlsPlugin = () =>
  defineFabricPlugin({
    name: 'fabric-shape-controls',
    setupCanvas(canvas, ctx, renderer) {
      const largeEnough = (obj: FabricObject) => {
        const scale = obj.getObjectScaling();
        return Math.min(obj.width * scale.x, obj.height * scale.y) * canvas.getZoom() >= MIN_SIZE;
      };
      /** 拖动开始时的圆角，同一次拖动内保持不变 */
      let radiusStart: { obj: FabricObject; value: number } | null = null;
      /** 图片拖动中的文档圆角（页面像素） */
      let pendingImageRadius: number | null = null;

      const radiusOf = (obj: FabricObject) => {
        if (obj instanceof Rect) return obj.rx;
        const el = renderer.getElement(obj);
        if (el?.type !== 'image' || !(obj instanceof FabricImage)) return 0;
        return (el.rx ?? 0) / (obj.scaleX || 1);
      };

      const radius = createParamControl({
        visible: obj => {
          const type = renderer.getElement(obj)?.type;
          return (type === 'rect' || type === 'image') && !obj.lockScalingX && largeEnough(obj);
        },
        position: obj => {
          const rx = radiusOf(obj);
          const zoom = canvas.getZoom();
          return {
            x: -obj.width / 2 + Math.max(rx, MIN_INSET / (zoom * (obj.scaleX || 1))),
            y: -obj.height / 2 + Math.max(rx, MIN_INSET / (zoom * (obj.scaleY || 1))),
          };
        },
        drag: (obj, point, start) => {
          if (radiusStart?.obj !== obj) radiusStart = { obj, value: radiusOf(obj) };
          const delta = (point.x - start.x + point.y - start.y) / 2;
          const max = Math.min(obj.width / 2, obj.height / 2);
          const value = Math.round(Math.max(0, Math.min(max, radiusStart.value + delta)));
          if (obj instanceof Rect) {
            obj.set({ rx: value, ry: value });
            return;
          }
          const el = renderer.getElement(obj);
          if (el?.type !== 'image' || !(obj instanceof FabricImage)) return;
          pendingImageRadius = value * (obj.scaleX || 1);
          obj.set({
            clipPath: createImageClipPath({ ...el, rx: pendingImageRadius, ry: pendingImageRadius }, obj.width, obj.height, obj.scaleX, obj.scaleY),
            dirty: true,
          });
        },
      });

      const starOf = (obj: FabricObject) => {
        const el = renderer.getElement(obj);
        return el?.type === 'shape' && el.geometry.kind === 'star' ? el.geometry : null;
      };
      const innerRadius = createParamControl({
        visible: obj => Boolean(starOf(obj)) && !obj.lockScalingX && largeEnough(obj),
        position: obj => {
          const { points, pathOffset } = obj as Polygon;
          return { x: points[1].x - pathOffset.x, y: points[1].y - pathOffset.y };
        },
        drag: (obj, point) => {
          const star = starOf(obj);
          if (!star) return;
          const { width, height } = obj;
          pendingRatio = getStarInnerRatio(star.points, width, height, { x: point.x + width / 2, y: point.y + height / 2 });
          (obj as Polygon).set({ points: getStarPoints(star.points, pendingRatio, width, height) });
          (obj as Polygon).setDimensions();
        },
      });
      let pendingRatio: number | null = null;

      const attach = (obj: FabricObject) => {
        const type = renderer.getElement(obj)?.type;
        if ((obj instanceof Rect || obj instanceof FabricImage) && type) obj.controls = { ...obj.controls, ydRadius: radius };
        else if (obj instanceof Polygon && type) obj.controls = { ...obj.controls, ydInnerRadius: innerRadius };
      };
      const onAdded = ({ target }: { target: FabricObject }) => attach(target);
      const onModified = ({ target, action }: { target: FabricObject; action?: string }) => {
        if (action !== PARAM_ACTION) return;
        radiusStart = null;
        const ratio = pendingRatio;
        pendingRatio = null;
        const imageRadius = pendingImageRadius;
        pendingImageRadius = null;
        if (target instanceof Rect) ctx.executeCommand?.('setSelectionStyle', { cornerRadius: target.rx });
        else if (target instanceof FabricImage && imageRadius !== null) {
          ctx.executeCommand?.('setSelectionStyle', { cornerRadius: imageRadius });
        } else if (ratio !== null) ctx.executeCommand?.('updateShapeGeometry', { innerRatio: ratio });
      };

      canvas.getObjects().forEach(attach);
      canvas.on('object:added', onAdded);
      canvas.on('object:modified', onModified);
      return () => {
        canvas.off('object:added', onAdded);
        canvas.off('object:modified', onModified);
        for (const obj of canvas.getObjects()) {
          const { ydRadius: _r, ydInnerRadius: _i, ...rest } = obj.controls;
          obj.controls = rest;
        }
      };
    },
  });
