import { observer } from 'mobx-react-lite';
import { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';
import { ColorPicker } from 'antd';
import { Textbox, cssGradient2FabricGradient } from '@ydesign/core';

type PageProps = {
  store: StoreType;
  components?: any;
};
type InputProps = {
  elements: Array<Textbox>;
  store: StoreType;
};
const TextFill = observer(({ elements, store }: InputProps) => {
  const fill = elements[0].fill;
  // 需要转换为antd认的value
  const getColorPickerValue = () => {
    if (!fill) return undefined;

    // 纯色字符串
    if (typeof fill === 'string') {
      return fill;
    }

    // fabric Gradient 对象 -> ColorPicker 渐变数组格式
    if (typeof fill === 'object' && 'colorStops' in fill && Array.isArray(fill.colorStops)) {
      return fill.colorStops.map((stop: { color: string; offset: number }) => ({
        color: stop.color,
        percent: stop.offset * 100,
      }));
    }

    return undefined;
  };
  const value = getColorPickerValue();
  // console.log('text fill value', value);
  return (
    <ColorPicker
      value={value}
      allowClear
      mode={['single', 'gradient']}
      onChangeComplete={color => {
        const colorValue = color.toCssString();
        if (colorValue.includes('gradient')) {
          console.log('渐变色');
          // 解析为 fabric 认可的渐变色
          const gradient = cssGradient2FabricGradient(colorValue);
          console.log(gradient);
          store.editor?.objectsHandler.setTextStyle({
            fill: gradient,
          });
        } else {
          console.log('纯色');
          console.log(colorValue);
          store.editor?.objectsHandler.setTextStyle({
            fill: colorValue,
          });
        }
      }}
    />
  );
});

const PROPS_MAP: { [key: string]: any } = {
  TextFill: TextFill,
  TextFontFamily: () => <div>TextFontFamily</div>,
  TextFontSize: () => <div>TextFontSize</div>,
  TextFontVariant: () => <div>TextFontVariant</div>,
  TextSpacing: () => <div>TextSpacing</div>,
  TextFilters: () => <div>TextFilters</div>,
  TextAiWrite: () => <div>AIText</div>,
};

export const TextToolbar = observer(({ store, components }: PageProps) => {
  const selectedElements = store.selectedElements;
  const keys = ['TextFill', 'TextFontFamily', 'TextFontSize', 'TextFontVariant', 'TextSpacing', 'TextFilters', 'TextAiWrite'];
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

export default TextToolbar;
