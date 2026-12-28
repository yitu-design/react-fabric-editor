import type { Canvas, TPointerEvent, TPointerEventInfo } from 'fabric';
import { nanoid } from 'nanoid';
import { getDrawBox, type DrawTool } from '../../models/draw';
import { getLineDrawing, getLineGeometry, snapLinePoint } from '../../models/line';
import { shapeGeometryToSvgPath, type Point2D } from '../../models/shapes';
import { defineFabricPlugin } from '../../renderer/fabric/fabric-plugin';

/** 拖动小于该屏幕距离视为单击，以默认尺寸插入 */
const CLICK_DISTANCE = 4;
const DEFAULT_SIZE = 120;
const DEFAULT_COLOR = '#2563eb';

/**
 * 拖拽绘制：`startDrawing(tool)` 后在画布上拖出图形，完成一个即退出并选中它。
 * Shift 锁定比例（直线为 45° 方向），Alt 从中心展开，单击以默认尺寸插入，Esc 取消。
 */
export const createDrawPlugin = () =>
  defineFabricPlugin({
    name: 'fabric-draw',
    setup(ctx) {
      // 状态放在 overlay 中，画布监听它的变化来进入或退出，UI 也据此显示当前工具
      ctx.registerCommand('startDrawing', (tool: DrawTool) => {
        ctx.executeCommand('finishImageCrop');
        ctx.select([]);
        ctx.setOverlay({ drawing: tool });
      });
      ctx.registerCommand('cancelDrawing', () => {
        if (ctx.getState().session.overlay?.drawing) ctx.setOverlay({ drawing: null });
      });
    },
    setupCanvas(canvas, ctx) {
      const getTool = () => ctx.getState().session.overlay?.drawing ?? null;
      let start: Point2D | null = null;
      let saved: Pick<Canvas, 'selection' | 'skipTargetFind' | 'defaultCursor'> | null = null;

      const clearPreview = () => canvas.clearContext(canvas.contextTop);

      const syncMode = (tool: DrawTool | null) => {
        if (tool && !saved) {
          const { selection, skipTargetFind, defaultCursor } = canvas;
          saved = { selection, skipTargetFind, defaultCursor };
          Object.assign(canvas, { selection: false, skipTargetFind: true, defaultCursor: 'crosshair' });
          canvas.setCursor('crosshair');
        } else if (!tool && saved) {
          Object.assign(canvas, saved);
          canvas.setCursor(saved.defaultCursor);
          saved = null;
          start = null;
          clearPreview();
        }
      };

      const boxOf = (tool: DrawTool, from: Point2D, to: Point2D, e: TPointerEvent) =>
        getDrawBox(from, to, {
          aspect: e.shiftKey ? (tool.type === 'shape' ? (tool.aspect ?? 1) : 1) : undefined,
          fromCenter: e.altKey,
        });

      const lineOf = (from: Point2D, to: Point2D, e: TPointerEvent) => {
        const end = e.shiftKey ? snapLinePoint(from, to) : to;
        return { start: e.altKey ? { x: 2 * from.x - end.x, y: 2 * from.y - end.y } : from, end };
      };

      const drawPreview = (tool: DrawTool, to: Point2D, e: TPointerEvent) => {
        const c = canvas.contextTop;
        clearPreview();
        c.save();
        c.transform(...canvas.viewportTransform);
        c.globalAlpha = 0.6;
        if (tool.type === 'line') {
          const points = lineOf(start!, to, e);
          const g = getLineGeometry(points.start, points.end);
          const width = tool.style?.strokeWidth ?? 4;
          const path = getLineDrawing(g.width, width, tool.style?.startMarker, tool.style?.endMarker);
          c.translate(g.x + g.width / 2, g.y);
          c.rotate((g.rotation * Math.PI) / 180);
          c.strokeStyle = c.fillStyle = tool.style?.stroke ?? DEFAULT_COLOR;
          c.lineWidth = width;
          c.stroke(new Path2D(path.shaft + path.heads));
          c.fill(new Path2D(path.solids));
        } else {
          const box = boxOf(tool, start!, to, e);
          const fill = tool.style?.fill;
          c.fillStyle = typeof fill === 'string' ? fill : (fill?.stops[0]?.color ?? DEFAULT_COLOR);
          c.translate(box.x, box.y);
          const path = new Path2D();
          if (tool.type === 'rect') {
            path.rect(0, 0, box.width, box.height);
          } else {
            const g = tool.geometry;
            const source = new Path2D(shapeGeometryToSvgPath(g, box.width, box.height));
            // 自由路径按自身 viewBox 拉伸到外框，参数化图形已按外框生成
            const scale = g.kind === 'path' ? [box.width / g.viewBox[0], box.height / g.viewBox[1]] : [1, 1];
            path.addPath(source, new DOMMatrix([scale[0], 0, 0, scale[1], 0, 0]));
          }
          c.fill(path);
        }
        c.restore();
        canvas.contextTopDirty = true;
      };

      const insert = (tool: DrawTool, from: Point2D, to: Point2D, e: TPointerEvent) => {
        const clicked = Math.hypot(to.x - from.x, to.y - from.y) * canvas.getZoom() < CLICK_DISTANCE;
        const id = `${tool.type}-${nanoid(10)}`;
        if (tool.type === 'line') {
          const half = DEFAULT_SIZE / 2;
          const points = clicked ? { start: { x: from.x - half, y: from.y }, end: { x: from.x + half, y: from.y } } : lineOf(from, to, e);
          ctx.executeCommand('addLine', { stroke: DEFAULT_COLOR, ...tool.style, id, ...points });
        } else {
          const aspect = tool.type === 'shape' ? (tool.aspect ?? 1) : 1.5;
          const box = clicked
            ? { x: from.x - (DEFAULT_SIZE * aspect) / 2, y: from.y - DEFAULT_SIZE / 2, width: DEFAULT_SIZE * aspect, height: DEFAULT_SIZE }
            : boxOf(tool, from, to, e);
          const frame = {
            id,
            x: Math.round(box.x),
            y: Math.round(box.y),
            width: Math.max(1, Math.round(box.width)),
            height: Math.max(1, Math.round(box.height)),
          };
          if (tool.type === 'rect') ctx.executeCommand('addRect', { fill: DEFAULT_COLOR, ...tool.style, ...frame });
          else ctx.executeCommand('addShape', { fill: DEFAULT_COLOR, ...tool.style, ...frame, geometry: tool.geometry });
        }
        ctx.select([id]);
      };

      const onDown = ({ e }: TPointerEventInfo) => {
        if (getTool() && !('button' in e && e.button !== 0)) start = canvas.getScenePoint(e);
      };
      const onMove = ({ e }: TPointerEventInfo) => {
        const tool = getTool();
        if (tool && start) drawPreview(tool, canvas.getScenePoint(e), e);
      };
      const onUp = ({ e }: TPointerEventInfo) => {
        const tool = getTool();
        if (!tool || !start) return;
        const from = start;
        const to = canvas.getScenePoint(e);
        // 先恢复画布交互再插入，新元素才能正常被选中
        ctx.setOverlay({ drawing: null });
        insert(tool, from, to, e);
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape' && getTool()) {
          e.preventDefault();
          ctx.setOverlay({ drawing: null });
        }
      };

      const offState = ctx.subscribe(s => s.session.overlay?.drawing ?? null, syncMode);
      const offPage = ctx.on('page:changed', () => ctx.executeCommand('cancelDrawing'));
      canvas.on('mouse:down', onDown);
      canvas.on('mouse:move', onMove);
      canvas.on('mouse:up', onUp);
      window.addEventListener('keydown', onKeyDown);
      syncMode(getTool());

      return () => {
        offState();
        offPage();
        canvas.off('mouse:down', onDown);
        canvas.off('mouse:move', onMove);
        canvas.off('mouse:up', onUp);
        window.removeEventListener('keydown', onKeyDown);
        syncMode(null);
      };
    },
  });
