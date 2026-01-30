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

type Props = {
  store: StoreType;
  components?: any;
};
const ButtonStyle = {
  root: {
    padding: '0 6px',
  },
};
export const ImageFitToBackground = ({ element }: { element: FabricImage }) => {
  console.log(element);
  return (
    <Button type="text" styles={ButtonStyle}>
      Fit to page
    </Button>
  );
};
export const ImageCrop = observer(() => {
  return (
    <Tooltip title="Crop">
      <Button
        type="text"
        styles={{
          root: {
            padding: '0 7px',
          },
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
