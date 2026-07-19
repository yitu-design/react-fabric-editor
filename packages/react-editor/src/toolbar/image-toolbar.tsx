import type { FabricImage } from '@ydesign/core';
import type { PathPoolItem } from '@/config';
import type { StoreType } from '../model/store';

import { observer } from 'mobx-react-lite';
import { Button, buttonVariants } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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

export const ImageFitToBackground = observer(({ element, store }: { element: FabricImage; store: StoreType }) => {
  const editor = store.editor;
  return (
    <Button
      variant="ghost"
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
    <Tooltip>
      <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={translate('toolbar.crop')}
          onClick={() => {
            const index = store.editor?.layerHandler.getLayer();
            store.editor?.imageCropHandler.cropStart(element, index, element.getSrc());
          }}
        >
          <Crop size={16} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{translate('toolbar.crop')}</TooltipContent>
    </Tooltip>
  );
});
export const ImageClip = observer(({ element, store }: { element: FabricImage; store: StoreType }) => {
  const shapes = PathShapeLibs.reduce<PathPoolItem[]>((acc, item) => acc.concat(item.children), []);
  const ceilHeight = Math.ceil(shapes.length / 4) || 1;

  return element.clipPath ? (
    <Button
      variant="ghost"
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
    <Popover>
      <PopoverTrigger
        className={cn(
          buttonVariants({
            variant: 'ghost',
          })
        )}
        aria-label={translate('toolbar.clip')}
      >
        {translate('toolbar.clip')}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-[316px] p-2">
        <div className="max-h-[313px] overflow-y-auto">
          <ShapesContainer style={{ height: 80 * ceilHeight, width: 300 }}>
            <div className="shape-list mb-2 flex flex-wrap content-start">
              {shapes.map((shape, index) => {
                return (
                  <Button
                    type="button"
                    variant="ghost"
                    className="shape-item relative aspect-square h-auto w-1/4 shrink-0 p-0"
                    key={index}
                    aria-label={`选择裁剪形状 ${index + 1}`}
                    onClick={() => {
                      store.editor?.objectsHandler.createMaskElement(element, shape);
                      store._triggerUpdate();
                    }}
                  >
                    <span className="shape-content absolute inset-0 flex items-center justify-center">
                      <svg overflow="visible" width="50" height="50">
                        <g transform={`scale(${50 / shape.viewBox[0]}, ${50 / shape.viewBox[1]}) translate(0,0) matrix(1,0,0,1,0,0)`}>
                          <path className="shape-path" d={shape.path} fill={'#ccc'} strokeMiterlimit={8} strokeLinecap="butt" />
                        </g>
                      </svg>
                    </span>
                  </Button>
                );
              })}
            </div>
          </ShapesContainer>
        </div>
      </PopoverContent>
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
  const keys = ['ImageFlip', 'ImageFilters', 'ImageFitToBackground', 'ImageClip', 'ImageCrop', 'ImageRemoveBackground', 'ImageEraserPen'];
  const currentToolbar = extendToolbar({ type: 'image', usedItems: keys, components: components });

  return (
    <ElementContainer
      items={currentToolbar}
      itemRender={(r: string) => {
        const RenderComponent = components[r] || PROPS_MAP[r];
        return RenderComponent && <RenderComponent elements={selectedElements} element={selectedElements[0]} store={store} key={r} />;
      }}
    ></ElementContainer>
  );
});
export default ImageToolbar;
