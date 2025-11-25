import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';

type PageProps = {
  store: StoreType;
  components?: any;
};

const PROPS_MAP: { [key: string]: any } = {
  TextFill: () => <div>TextFill</div>,
  TextFontFamily: () => <div>TextFontFamily</div>,
  TextFontSize: () => <div>TextFontSize</div>,
  TextFontVariant: () => <div>TextFontVariant</div>,
  TextSpacing: () => <div>TextSpacing</div>,
  TextFilters: () => <div>TextFilters</div>,
  TextAiWrite: () => <div>AI文案</div>,
};
export const TextToolbar = observer(({ store, components }: PageProps) => {
  const selectedElements = store.selectedElements;
  const keys = ['TextFill', 'TextFontFamily', 'TextFontSize', 'TextFontVariant', 'TextSpacing', 'TextFilters', 'TextAiWrite'];
  const currentTextToolbar = extendToolbar({ type: 'text', usedItems: keys, components: components });
  return (
    <ElementContainer
      items={currentTextToolbar}
      itemRender={(r: string) => {
        console.log('r ---> ', r);
        const RenderComponent = components[r] || PROPS_MAP[r];
        return (
          RenderComponent && <RenderComponent elements={selectedElements} element={selectedElements[0]} store={store} key={r} />
        );
      }}
    ></ElementContainer>
  );
});

export default TextToolbar;
