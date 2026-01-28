import { observer } from 'mobx-react-lite';
import { useEffect, useState, useCallback } from 'react';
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

/**
 * 将 fill 值转换为 ColorPicker 可识别的格式
 */
const convertFillToPickerValue = (fill: any) => {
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

const TextFill = observer(({ elements, store }: InputProps) => {
  const textbox = elements[0];
  const [currentFill, setCurrentFill] = useState<any>(textbox.fill);

  /**
   * 获取当前选区的 fill 样式
   * 优先级：选区样式 > 整体 fill
   */
  const getSelectionFill = useCallback(() => {
    const { selectionStart, selectionEnd } = textbox;

    // 有选区时，获取选区起始位置的样式
    if (selectionStart !== selectionEnd && selectionStart !== undefined) {
      const styles = textbox.getSelectionStyles(selectionStart, selectionStart + 1);
      if (styles.length > 0 && styles[0].fill !== undefined) {
        return styles[0].fill;
      }
    }

    // 没有选区或选区没有特殊样式，返回整体 fill
    return textbox.fill;
  }, [textbox]);

  // 监听选区变化，更新颜色显示
  useEffect(() => {
    const canvas = store.editor?.customCanvas?.canvas;
    if (!canvas) return;

    const handleSelectionChange = () => {
      setCurrentFill(getSelectionFill());
    };

    // 监听文本选区变化事件
    canvas.on('text:selection:changed', handleSelectionChange);
    // 监听编辑进入/退出
    canvas.on('text:editing:entered', handleSelectionChange);
    canvas.on('text:editing:exited', handleSelectionChange);

    // 初始化
    setCurrentFill(getSelectionFill());

    return () => {
      canvas.off('text:selection:changed', handleSelectionChange);
      canvas.off('text:editing:entered', handleSelectionChange);
      canvas.off('text:editing:exited', handleSelectionChange);
    };
  }, [store.editor?.customCanvas?.canvas, getSelectionFill]);

  // 当元素变化时更新
  useEffect(() => {
    setCurrentFill(getSelectionFill());
  }, [textbox, getSelectionFill]);

  const value = convertFillToPickerValue(currentFill);

  return (
    <ColorPicker
      value={value}
      allowClear
      mode={['single', 'gradient']}
      onChangeComplete={color => {
        const colorValue = color.toCssString();
        if (colorValue.includes('gradient')) {
          const gradient = cssGradient2FabricGradient(colorValue);
          store.editor?.objectsHandler.setTextStyle({
            fill: gradient,
          });
        } else {
          store.editor?.objectsHandler.setTextStyle({
            fill: colorValue,
          });
        }
        // 更新当前显示
        setCurrentFill(getSelectionFill());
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
