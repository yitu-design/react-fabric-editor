import { getLineDrawing, type LineMarker, type LineProps, type ShapeGeometry } from '@ydesign/core';
import { v4 as uuid } from 'uuid';
import type { StoreType } from '../model/store';
import { useActivePage } from '../hooks';
import { PathLineLibs, PathShapeLibs, type LinePoint, type PathPoolItem } from '../config';
import { cn } from '@/lib/utils';
import { translate } from '@/utils/l10n';
import { observer } from 'mobx-react-lite';

const marker = (point: LinePoint): LineMarker => (point === 'dot' ? 'circle' : point || 'none');
const lines = PathLineLibs.flatMap(group => group.children)
  .filter(line => !line.isBroken && !line.isCurve && !line.isCubic)
  .map(({ points, style }) => ({
    startMarker: marker(points[0]),
    endMarker: marker(points[1]),
    strokeDash: style === 'dashed' ? [12, 8] : undefined,
  }));

function geometryFor(shape: PathPoolItem): ShapeGeometry {
  if (shape.type === 'circle' || shape.type === 'ellipse') return { kind: 'ellipse' };
  if (shape.type === 'triangle') return { kind: 'polygon', sides: 3 };
  return { kind: 'path', d: shape.path, viewBox: shape.viewBox };
}

export const ShapesPanel = observer(({ store }: { store: StoreType }) => {
  const page = useActivePage(store);
  const { commands } = store.editor;
  const drawShape = (shape: PathPoolItem) => {
    const id = uuid();
    const aspect = shape.type === 'ellipse' ? 2 : shape.viewBox[0] / shape.viewBox[1];
    const width = Math.min(page.width, page.height * aspect) * 0.8;
    const height = width / aspect;
    const props = { id, width, height, x: (page.width - width) / 2, y: (page.height - height) / 2, fill: '#ccc' };
    if (shape.type === 'rect') commands.addRect(props);
    else commands.addShape({ ...props, geometry: geometryFor(shape) });
    commands.select([id]);
  };

  const drawLine = (line: (typeof lines)[number]) => {
    const id = uuid();
    const y = page.height / 2;
    commands.addLine({
      ...line,
      id,
      start: { x: page.width * 0.1, y },
      end: { x: page.width * 0.9, y },
    } satisfies LineProps);
    commands.select([id]);
  };
  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'auto' }}
      className="no-scrollbar"
    >
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      {PathShapeLibs.map((item, i) => {
        return (
          <div className="category" key={i}>
            <div className={cn('category-name', 'text-base px-2 mt-2')} key={item.name}>
              {translate('sidePanel.shapes')}
            </div>
            <div className={cn('shape-list', 'flex flex-wrap content-start mb-2')}>
              {item.children.map((shape, index) => {
                return (
                  <button
                    type="button"
                    aria-label={`${item.name} ${index + 1}`}
                    className={cn('shape-item', 'w-[25%] h-0 pb-[25%] relative cursor-pointer shrink-0 mb-[1.2%]')}
                    key={index}
                    onClick={() => drawShape(shape)}
                  >
                    <div className={cn('shape-content', 'absolute inset-0 flex justify-center items-center')}>
                      <svg overflow="visible" width="50" height="50">
                        <g
                          transform={`scale(${50 / shape.viewBox[0]}, ${50 / shape.viewBox[1]}) translate(0,0) matrix(1,0,0,1,0,0)`}
                        >
                          <path
                            className="shape-path"
                            d={shape.path}
                            fill={'#ccc'}
                            strokeMiterlimit={8}
                            strokeLinecap="butt"
                          />
                        </g>
                      </svg>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      <div className="category-name mt-2 px-2 text-base">{PathLineLibs[0].name}</div>
      <div className="shape-list mb-2 flex flex-wrap">
        {lines.map((line, index) => {
          const drawing = getLineDrawing(46, 2, line.startMarker, line.endMarker);
          return (
            <button
              type="button"
              key={index}
              className="shape-item flex aspect-square w-1/4 cursor-pointer items-center justify-center text-muted-foreground"
              aria-label={`${PathLineLibs[0].name} ${index + 1}`}
              onClick={() => drawLine(line)}
            >
              <svg width="50" height="50" viewBox="-25 -25 50 50" fill="none" stroke="currentColor" strokeWidth={2}>
                <path d={drawing.shaft} strokeDasharray={line.strokeDash ? '6 4' : undefined} />
                <path d={drawing.heads} />
                <path d={drawing.solids} fill="currentColor" stroke="none" />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
});
