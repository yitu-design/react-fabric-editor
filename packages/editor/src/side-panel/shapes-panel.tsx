import type { PathPoolItem } from '../config';

import { StoreType } from '../model/store';
import { PathShapeLibs } from '../config';
import { cn } from '@/lib/utils';
import { translate } from '@/utils/l10n';
import { observer } from 'mobx-react-lite';

export const ShapesPanel = observer(({ store }: { store: StoreType }) => {
  // 添加形状
  const drawPath = (shape: PathPoolItem) => {
    store.editor?.objectsHandler.createPathElement(shape.path);
  };

  // 原生形状
  const drawShape = (shape: PathPoolItem) => {
    store.editor?.objectsHandler.createShapeElement(shape.type!);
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
                  <div
                    className={cn('shape-item', 'w-[25%] h-0 pb-[25%] relative cursor-pointer shrink-0 mb-[1.2%]')}
                    key={index}
                    onClick={() => {
                      if (shape.type) {
                        drawShape(shape);
                      } else {
                        drawPath(shape);
                      }
                    }}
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
                            // stroke="#000"
                            // strokeWidth={2}
                            strokeMiterlimit={8}
                            strokeLinecap="butt"
                            // vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      </svg>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
});
