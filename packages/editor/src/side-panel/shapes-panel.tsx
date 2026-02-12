// import { Row, Col } from 'antd';
import { StoreType } from '../model/store';
import { PathShapeLibs } from '../config';

import { cn } from '@/lib/utils';

export const ShapesPanel = ({ store }: { store: StoreType }) => {
  console.log('ShapesPanel', store);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'auto' }}>
      {PathShapeLibs.map((item, i) => {
        return (
          <div className="category" key={i}>
            <div className={cn('category-name', 'text-sm p-2 mb-2')} key={item.type}>
              {item.type}
            </div>
            <div className={cn('shape-list', 'flex flex-wrap content-start mb-2')}>
              {item.children.map((shape, index) => {
                return (
                  <div className={cn('shape-item', 'w-[25%] h-0 pb-[25%] relative')} key={index}>
                    <div className="shape-content">
                      <svg overflow="visible" width="20" height="20">
                        <g
                          transform={`scale(${20 / shape.viewBox[0]}, ${20 / shape.viewBox[1]}) translate(0,0) matrix(1,0,0,1,0,0)`}
                        >
                          <path
                            className="shape-path"
                            d={shape.path}
                            fill={'#ccc'}
                            stroke="#000"
                            strokeWidth={2}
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
};
