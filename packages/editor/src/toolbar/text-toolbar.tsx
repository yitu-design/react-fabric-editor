import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';

type PageProps = {
  store: StoreType;
  components?: any;
};

const PROPS_MAP = {};
export const TextToolbar = observer(({ store, components }: PageProps) => {
  const keys = ['TextFill', 'TextFontFamily', 'TextFontSize', 'TextFontVariant', 'TextSpacing', 'TextFilters'];
  // const r = extendToolbar({ type: 'text', usedItems: keys, components: components });
  return <ElementContainer></ElementContainer>;
});

export default TextToolbar;
