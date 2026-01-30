import { observer } from 'mobx-react-lite';
import type { StoreType } from '../model/store';
import { FiltersPicker } from '../toolbar/filters-picker';
import { extendToolbar, ElementContainer } from './element-container';
import { FlipButton } from './flip-button';

type Props = {
  store: StoreType;
  components?: any;
};

const PROPS_MAP: { [key: string]: any } = {
  ImageFlip: FlipButton,
  ImageFilters: FiltersPicker,
};
export const ImageToolbar = observer(({ store, components }: Props) => {
  const selectedElements = store.selectedElements;
  const keys = ['ImageFlip', 'ImageFilters'];
  const currentTextToolbar = extendToolbar({ type: 'text', usedItems: keys, components: components });

  return (
    <ElementContainer
      items={currentTextToolbar}
      itemRender={(r: string) => {
        const RenderComponent = components[r] || PROPS_MAP[r];
        return RenderComponent && <RenderComponent elements={selectedElements} element={selectedElements[0]} store={store} key={r} />;
      }}
    ></ElementContainer>
  );
});
export default ImageToolbar;
