import { useState } from 'react';
import { getLineDrawing, type DrawTool, type EditorSnapshot, type LineElement, type LineMarker } from '@ydesign/core/headless';
import { observer } from 'mobx-react-lite';
import { v4 as uuid } from 'uuid';
import type { StoreType } from '../model/store';
import { getShapeGeometry, PathLineLibs, PathShapeLibs, type LinePoint, type PathPoolItem } from '../config';
import { getShapeAspect, getShapeGroupLabel, ShapeGrid } from '@/components/shape-library';
import { Switch } from '@/components/ui/switch';
import { translate } from '@/utils/l10n';
import { useEditorState } from '../hooks';

const FILL = '#cccccc';
const marker = (point: LinePoint): LineMarker => (point === 'dot' ? 'circle' : point || 'none');
const lines = PathLineLibs.flatMap(group => group.children).map(({ points, style }) => ({
  stroke: '#000000',
  startMarker: marker(points[0]),
  endMarker: marker(points[1]),
  // 单位为线宽的倍数，与工具栏的虚线选项一致
  strokeDash: style === 'dashed' ? [2, 1] : undefined,
})) satisfies Array<Partial<LineElement>>;

const selectDrawing = (state: EditorSnapshot) => Boolean(state.session.overlay?.drawing);

export const ShapesPanel = observer(({ store }: { store: StoreType }) => {
  const { commands } = store.editor;
  const drawing = useEditorState(selectDrawing, store);
  const [drawMode, setDrawMode] = useState(false);
  const [picked, setPicked] = useState<object>();
  const isActive = (item: object) => drawing && picked === item;

  /** 进入绘制；再次点击同一项则取消 */
  const toggleDrawing = (item: object, tool: DrawTool) => {
    if (isActive(item)) return commands.cancelDrawing();
    setPicked(item);
    commands.startDrawing(tool);
  };

  const pickShape = (shape: PathPoolItem) => {
    const aspect = getShapeAspect(shape);
    if (drawMode) {
      return toggleDrawing(
        shape,
        shape.type === 'rect'
          ? { type: 'rect', style: { fill: FILL, ...(shape.cornerRatio && { rx: 24, ry: 24 }) } }
          : { type: 'shape', geometry: getShapeGeometry(shape), aspect, style: { fill: FILL } }
      );
    }
    const page = store.activePage;
    const id = uuid();
    const width = Math.min(page.width, page.height * aspect) * 0.8;
    const height = width / aspect;
    const props = { id, width, height, x: (page.width - width) / 2, y: (page.height - height) / 2, fill: FILL };
    if (shape.type === 'rect') {
      const radius = Math.min(width, height) * (shape.cornerRatio ?? 0);
      commands.addRect({ ...props, rx: radius, ry: radius });
    } else commands.addShape({ ...props, geometry: getShapeGeometry(shape) });
    commands.select([id]);
  };

  const pickLine = (line: (typeof lines)[number]) => {
    if (drawMode) return toggleDrawing(line, { type: 'line', style: line });
    const page = store.activePage;
    const id = uuid();
    const y = page.height / 2;
    commands.addLine({ ...line, id, start: { x: page.width * 0.1, y }, end: { x: page.width * 0.9, y } });
    commands.select([id]);
  };

  return (
    <div className="flex h-full flex-col gap-4 overflow-auto [scrollbar-width:none]">
      <div className="space-y-1 px-2 pt-2">
        <label className="flex cursor-pointer items-center justify-between text-sm">
          {translate('sidePanel.drawOnCanvas')}
          <Switch
            checked={drawMode}
            onCheckedChange={checked => {
              setDrawMode(checked);
              if (!checked) commands.cancelDrawing();
            }}
          />
        </label>
        {drawMode && <p className="text-xs text-muted-foreground">{translate('sidePanel.drawOnCanvasTip')}</p>}
      </div>
      <section>
        <h3 className="mb-1 px-2 text-base">{translate('sidePanel.lines')}</h3>
        <div className="grid grid-cols-4 gap-1">
          {lines.map((line, index) => {
            const path = getLineDrawing(46, 2, line.startMarker, line.endMarker);
            return (
              <button
                type="button"
                key={index}
                className="yd-close-panel flex aspect-square cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-accent aria-pressed:ring-2 aria-pressed:ring-ring"
                aria-label={`${translate('sidePanel.lines')} ${index + 1}`}
                aria-pressed={isActive(line)}
                onClick={() => pickLine(line)}
              >
                <svg width="50" height="50" viewBox="-25 -25 50 50" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d={path.shaft} strokeDasharray={line.strokeDash?.map(n => n * 2).join(' ')} />
                  <path d={path.heads} />
                  <path d={path.solids} fill="currentColor" stroke="none" />
                </svg>
              </button>
            );
          })}
        </div>
      </section>
      {PathShapeLibs.map((group, index) => {
        const label = getShapeGroupLabel(group);
        return (
          <section key={group.name} className={index === PathShapeLibs.length - 1 ? 'pb-2' : undefined}>
            <h3 className="mb-1 px-2 text-base">{label}</h3>
            <ShapeGrid shapes={group.children} getLabel={index => `${label} ${index + 1}`} isActive={isActive} onPick={pickShape} />
          </section>
        );
      })}
    </div>
  );
});
