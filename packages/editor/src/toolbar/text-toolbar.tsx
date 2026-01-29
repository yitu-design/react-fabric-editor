import { observer } from 'mobx-react-lite';
import { useEffect, useState, useCallback } from 'react';
import { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';
import { ColorPicker, Popover, Button, Input } from 'antd';
import { Textbox, cssGradient2FabricGradient } from '@ydesign/core';
import { globalFonts } from '@/utils/fonts';
import type { FONT } from '@/utils/fonts';
import { convertFillToPickerValue, getJSONFontFamily } from '@/utils';
import { ChevronDown } from 'lucide-react';
import { FixedSizeList } from 'react-window';
import styled from 'styled-components';

const FontImg = styled.img`
  height: 20px;

  .bp5-dark & {
    filter: invert(1);
  }
`;

const { Search } = Input;

type PageProps = {
  store: StoreType;
  components?: any;
};
type InputProps = {
  elements: Array<Textbox>;
  store: StoreType;
};
type FontMenuProps = {
  fonts: string[];
  activeFont: string;
  activeFontLabel: string;
  store: StoreType;
  onFontSelect: (font: string) => void;
};
type SearchFontProps = {
  onChange: (font: string) => void;
  defaultValue: string;
};
type FontItemProps = {
  fontFamily: string;
  modifiers: {
    active: boolean;
    disabled?: boolean;
  };
  store: StoreType;
  handleClick: (font: string) => void;
  isCustom?: FONT;
};

/**
 * 字体列表项组件
 * 支持显示分隔线和字体名称
 */
const FontItem = ({ fontFamily, handleClick, modifiers, store, isCustom }: FontItemProps) => {
  const [l, s] = useState(!isCustom);

  // 加载字体（如果尚未加载）
  useEffect(() => {
    l || store.loadFont(fontFamily);
  }, [fontFamily, l]);

  // 分隔线处理
  if (fontFamily === '_divider') {
    return <div style={{ borderTop: '1px solid #e8e8e8', margin: '5px 0' }} />;
  }

  // console.log('l ---> ', l);
  const m = l ? fontFamily : fontFamily;

  return (
    <Button
      type={modifiers.active ? 'primary' : 'text'}
      block
      style={{ justifyContent: 'start' }}
      onClick={() => handleClick(fontFamily)}
      disabled={modifiers.disabled}
      styles={{
        root: {
          fontFamily: '"' + fontFamily + '"',
        },
        content: {
          textOverflow: 'ellipsis',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        },
      }}
    >
      {m}
    </Button>
  );
};

const SearchFont = ({ onChange, defaultValue }: SearchFontProps) => {
  return (
    <Search
      placeholder={defaultValue}
      allowClear
      onChange={e => {
        onChange(e.target.value);
      }}
      style={{ width: 210 }}
    />
  );
};

const FontMenu = ({ store, fonts, activeFont, activeFontLabel, onFontSelect }: FontMenuProps) => {
  const [keyword, setKeyword] = useState('');
  // 过滤字体列表
  const filteredFonts = fonts.filter(font => font.toLowerCase().includes(keyword.toLowerCase()));
  return (
    <Popover
      content={
        <div>
          <SearchFont defaultValue={keyword} onChange={value => setKeyword(value ?? '')} />
          <div style={{ paddingTop: 5 }}>
            <FixedSizeList itemCount={filteredFonts.length} itemSize={30} width={210} height={Math.min(400, 30 * filteredFonts.length) + 10}>
              {({ index, style }) => {
                const fontFamily = filteredFonts[index];
                return (
                  <div style={style}>
                    <FontItem
                      key={fontFamily}
                      fontFamily={fontFamily}
                      modifiers={{ active: activeFont === fontFamily }}
                      handleClick={() => onFontSelect(fontFamily)}
                      store={store}
                      isCustom={store.fonts.find(e => e.fontFamily === fontFamily) || globalFonts.find(e => e.fontFamily === fontFamily)}
                    />
                  </div>
                );
              }}
            </FixedSizeList>
          </div>
        </div>
      }
      trigger="click"
    >
      <Button
        type="text"
        style={{
          marginRight: 5,
          fontFamily: '"' + activeFont + '"',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          maxHeight: 30,
        }}
      >
        {activeFontLabel}
        <ChevronDown size={16} />
      </Button>
    </Popover>
  );
};

const TextFontFamily = observer(({ elements, store }: InputProps) => {
  const i = store.fonts.concat(globalFonts).map(e => e.fontFamily);
  let l = elements[0].fontFamily;
  l.length > 15 && (l = l.slice(0, 15) + '...');
  // 他在获取模板中的所有字体
  const fontsList = getJSONFontFamily(store.objects);
  const renderFontList = [...new Set(fontsList.concat('_divider').concat(i))];
  return (
    <FontMenu
      fonts={renderFontList}
      activeFont={elements[0].fontFamily}
      activeFontLabel={l}
      store={store}
      onFontSelect={e => {
        console.log('e =-> 设置这个字体', e);
      }}
    />
  );
});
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
  TextFontFamily: TextFontFamily,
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
