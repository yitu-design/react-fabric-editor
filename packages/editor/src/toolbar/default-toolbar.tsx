import { extendToolbar, ElementContainer } from './element-container';
import { StoreType } from '../model/store';

const PROPS_MAP: { [key: string]: any } = {
  DefaultBackgroundColorPicker: () => <div>DefaultBackgroundColorPicker</div>,
};

type PageProps = {
  store: StoreType;
  components?: any;
};

const DefaultToolbar = ({ store, components }: PageProps) => {
  const keys = ['DefaultBackgroundColorPicker'];
  const currentDefaultToolbar = extendToolbar({ type: 'default', usedItems: keys, components: components });
  return (
    <ElementContainer
      items={currentDefaultToolbar}
      itemRender={(r: string) => {
        const RenderComponent = components[r] || PROPS_MAP[r];
        return RenderComponent && <RenderComponent store={store} key={r} />;
      }}
    ></ElementContainer>
  );
};

export default DefaultToolbar;
