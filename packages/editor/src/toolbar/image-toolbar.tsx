import { observer } from 'mobx-react-lite';
import type { FabricImage } from '@ydesign/core';
import { Button, Tooltip } from 'antd';
import { Crop } from 'lucide-react';

import type { StoreType } from '../model/store';
import { FiltersPicker } from '../toolbar/filters-picker';
import { extendToolbar, ElementContainer } from './element-container';
import { FlipButton } from './flip-button';
import { ImageRemoveBackground } from './image-remove-background';
import { ImageEraserPen } from './image-eraser-pen';
import { getImageSize, getCrop } from '../utils/image';

type Props = {
  store: StoreType;
  components?: any;
};
const ButtonStyle = {
  root: {
    padding: '0 6px',
  },
};
export const ImageFitToBackground = ({ element, store }: { element: FabricImage; store: StoreType }) => {
  return (
    <Button
      type="text"
      styles={ButtonStyle}
      onClick={async () => {
        const w = store.width + 2 * store.bleed;
        const h = store.height + 2 * store.bleed;
        console.log('w, h ---> ', w, h);
        const img = await getImageSize(element.getSrc());
        const cropImg = getCrop({ width: w, height: h }, img);
        console.log('cropImg', cropImg);
        // 设置这个图片
      }}
    >
      Fit to page
    </Button>
  );
};
export const ImageCrop = observer(({ element, store }: { element: FabricImage; store: StoreType }) => {
  return (
    <Tooltip title="Crop">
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
export const ImageClip = observer(() => {
  return (
    <Button type="text" styles={ButtonStyle}>
      Apply mask
    </Button>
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
          RenderComponent && <RenderComponent elements={selectedElements} element={selectedElements[0]} store={store} key={r} />
        );
      }}
    ></ElementContainer>
  );
});
export default ImageToolbar;
