import type { FabricImage } from '@ydesign/core';
import type { PathPoolItem } from '@/config';
import type { StoreType } from '../model/store';

import { observer } from 'mobx-react-lite';
import { Button, Tooltip, Popover } from 'antd';
import { Crop } from 'lucide-react';
import styled from 'styled-components';

import { FiltersPicker } from '../toolbar/filters-picker';
import { extendToolbar, ElementContainer } from './element-container';
import { FlipButton } from './flip-button';
import { ImageRemoveBackground } from './image-remove-background';
import { ImageEraserPen } from './image-eraser-pen';
import { getCrop } from '../utils/image';
import { TYPES, figureToSvg } from '../utils/figure-to-svg';
import { svgToURL } from '../utils/svg';
// import { ImagesGrid } from '../side-panel/images-grid';
import { PathShapeLibs } from '@/config';
import { cn } from '@/lib/utils';
import { translate } from '@/utils/l10n';

const subTypes = Object.keys(TYPES);
const FIGURE_DEFAULTS = [{ width: 300, height: 300, fill: 'lightgray', stroke: '#0c0c0c', strokeWidth: 0, url: '' }];
const FIGURES: any = [];

subTypes.forEach(e => {
  FIGURE_DEFAULTS.forEach(t => {
    FIGURES.push(Object.assign({ subType: e }, t));
  });
});

FIGURES.forEach((e: any) => {
  e.url = svgToURL(figureToSvg(e));
});

const ShapesContainer = styled.div`
  height: 220px;
`;

type Props = {
  store: StoreType;
  components?: any;
};
const ButtonStyle = {
  root: {
    padding: '0 7px',
  },
};
export const ImageFitToBackground = observer(({ element, store }: { element: FabricImage; store: StoreType }) => {
  const editor = store.editor;
  return (
    <Button
      type="text"
      styles={ButtonStyle}
      onClick={async () => {
        const targetWidth = store.width + 2 * store.bleed;
        const targetHeight = store.height + 2 * store.bleed;

        // 获取 workarea 的实际位置（onDragging 调整后可能有偏移）
        const workarea = editor?.workareaHandler?.getWorkarea();
        const workareaLeft = workarea?.left || 0;
        const workareaTop = workarea?.top || 0;

        // 获取原始图片尺寸
        const originalImage = element.getOriginalSize();
        const imageSize = {
          width: originalImage.width,
          height: originalImage.height,
        };

        // 计算裁剪参数
        const crop = getCrop({ width: targetWidth, height: targetHeight }, imageSize);

        // 应用裁剪和缩放
        element.set({
          cropX: crop.cropX,
          cropY: crop.cropY,
          width: crop.width,
          height: crop.height,
          // 缩放到目标尺寸
          scaleX: targetWidth / crop.width,
          scaleY: targetHeight / crop.height,
          // 定位到 workarea 实际位置（考虑 bleed）
          left: workareaLeft - store.bleed,
          top: workareaTop - store.bleed,
        });

        element.setCoords();
        editor?.customCanvas?.canvas?.requestRenderAll();
        editor?.historyHandler.save('update');
      }}
    >
      {translate('toolbar.fitToBackground')}
    </Button>
  );
});
export const ImageCrop = observer(({ element, store }: { element: FabricImage; store: StoreType }) => {
  return (
    <Tooltip title={translate('toolbar.crop')}>
      <Button
        type="text"
        styles={{
          root: {
            padding: '0 7px',
          },
        }}
        onClick={() => {
          const index = store.editor?.layerHandler.getLayer();
          store.editor?.imageCropHandler.cropStart(element, index, element.getSrc());
        }}
      >
        <Crop size={16} />
      </Button>
    </Tooltip>
  );
});
export const ImageClip = observer(({ element, store }: { element: FabricImage; store: StoreType }) => {
  const shapes = PathShapeLibs.reduce<PathPoolItem[]>((acc, item) => acc.concat(item.children), []);
  const ceilHeight = Math.ceil(shapes.length / 4) || 1;

  return element.clipPath ? (
    <Button
      type="text"
      styles={ButtonStyle}
      onClick={() => {
        element.set({ clipPath: null });
        store.editor?.customCanvas?.canvas?.requestRenderAll();
        store._triggerUpdate();
        store.editor?.historyHandler.save('update');
      }}
    >
      {translate('toolbar.removeClip')}
    </Button>
  ) : (
    <Popover
      styles={{
        container: {
          padding: '5px 10px',
        },
      }}
      content={
        <div style={{ maxHeight: 313, overflowY: 'auto' }}>
          <ShapesContainer style={{ height: 80 * ceilHeight, width: 300 }}>
            <div className={cn('shape-list', 'flex flex-wrap content-start mb-2')}>
              {shapes.map((shape, index) => {
                return (
                  <div
                    className={cn('shape-item', 'w-[25%] h-0 pb-[25%] relative cursor-pointer shrink-0 mb-[1.2%]')}
                    key={index}
                    onClick={() => {
                      store.editor?.objectsHandler.createMaskElement(element, shape);
                      store._triggerUpdate();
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
                            strokeMiterlimit={8}
                            strokeLinecap="butt"
                          />
                        </g>
                      </svg>
                    </div>
                  </div>
                );
              })}
            </div>
          </ShapesContainer>
        </div>
      }
      trigger="click"
    >
      <Button type="text" styles={ButtonStyle}>
        {translate('toolbar.clip')}
      </Button>
    </Popover>
  );
});

const PROPS_MAP: { [key: string]: any } = {
  ImageFlip: FlipButton,
  ImageFilters: FiltersPicker,
  ImageFitToBackground,
  ImageCrop,
  ImageClip,
  ImageRemoveBackground,
  ImageEraserPen,
};
export const ImageToolbar = observer(({ store, components }: Props) => {
  const selectedElements = store.selectedElements;
  const keys = [
    'ImageFlip',
    'ImageFilters',
    'ImageFitToBackground',
    'ImageClip',
    'ImageCrop',
    'ImageRemoveBackground',
    'ImageEraserPen',
  ];
  const currentTextToolbar = extendToolbar({ type: 'text', usedItems: keys, components: components });

  return (
    <ElementContainer
      items={currentTextToolbar}
      itemRender={(r: string) => {
        const RenderComponent = components[r] || PROPS_MAP[r];
        return (
          RenderComponent && (
            <RenderComponent elements={selectedElements} element={selectedElements[0]} store={store} key={r} />
          )
        );
      }}
    ></ElementContainer>
  );
});
export default ImageToolbar;
