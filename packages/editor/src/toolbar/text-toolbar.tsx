import { observer } from 'mobx-react-lite';
import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';
import { ColorPicker, Popover, Button, Input, InputNumber, Space, Slider, Tooltip } from 'antd';
import { Textbox, cssGradient2FabricGradient } from '@ydesign/core';
import { globalFonts } from '@/utils/fonts';
import { convertFillToPickerValue, getJSONFontFamily } from '@/utils';
import {
  ChevronDown,
  TextAlignStart,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignJustify,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  ListChevronsUpDown,
  TextWrap,
} from 'lucide-react';
import { FixedSizeList } from 'react-window';
import styled from 'styled-components';

import { FiltersPicker } from './filters-picker';
import { TextAiWrite } from './text-ai-write';

import { translate } from '@/utils/l10n';

import type { ColorPickerProps, GetProp, InputNumberProps } from 'antd';
import type { FONT } from '@/utils/fonts';

type Color = GetProp<ColorPickerProps, 'value'>;

const FontImg = styled.img`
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
  fonts: FONT[];
  activeFont: string;
  activeFontLabel: string;
  store: StoreType;
  onFontSelect: (font: FONT) => void;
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
  item: FONT;
};

const FontItem = ({ fontFamily, handleClick, modifiers, store, isCustom, item }: FontItemProps) => {
  const [custom, setCustom] = useState(!isCustom);

  // 加载字体（如果尚未加载）
  useEffect(() => {
    custom || store.loadFont(fontFamily);
  }, [fontFamily, custom]);

  // 分隔线处理
  if (fontFamily === '_divider') {
    return <div style={{ width: '100%', height: 1, background: '#e8e8e8' }} />;
  }

  // const m = custom ? fontFamily : fontFamily;

  return (
    <Button
      block
      style={{ justifyContent: 'start' }}
      onClick={() => handleClick(fontFamily)}
      type="text"
      // type={modifiers.active ? 'primary' : 'text'}
      disabled={modifiers.disabled}
      styles={{
        root: {
          fontFamily: '"' + fontFamily + '"',
          background: modifiers.active ? '#e8e8e8' : '',
        },
        content: {
          textOverflow: 'ellipsis',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        },
      }}
    >
      <FontImg
        // className="h-full"
        // style={{ filter: `invert(${item.src?.indexOf('font_new/') > -1 ? '0.2' : '0.8'})` }}
        alt={fontFamily}
        src={item.img}
        onError={() => {
          console.log('加载失败');
          setCustom(false);
        }}
      />
    </Button>
  );
};
const FontSearch = ({ onChange, defaultValue }: SearchFontProps) => {
  return (
    <Search
      placeholder={defaultValue}
      allowClear
      onChange={e => {
        onChange(e.target.value);
      }}
    />
  );
};
const FontMenu = ({ store, fonts, activeFont, activeFontLabel, onFontSelect }: FontMenuProps) => {
  const [keyword, setKeyword] = useState('');
  const filteredFonts = fonts.filter(font => {
    const name = font.name || font.fontFamily;
    return name.toLowerCase().includes(keyword.toLowerCase());
  });
  const activeFontItem = fonts.find(e => e.fontFamily === activeFont);

  return (
    <Popover
      content={
        <div>
          <FontSearch defaultValue={'搜索字体'} onChange={value => setKeyword(value ?? '')} />
          <div style={{ paddingTop: 10 }}>
            <FixedSizeList itemCount={filteredFonts.length} itemSize={32} width={255} height={Math.min(400, 30 * filteredFonts.length) + 10}>
              {({ index, style }) => {
                const item = filteredFonts[index];
                return (
                  <div style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FontItem
                      key={item.fontFamily}
                      fontFamily={item.fontFamily}
                      modifiers={{ active: activeFont === item.fontFamily }}
                      handleClick={() => onFontSelect(item)}
                      store={store}
                      item={item}
                      isCustom={store.fonts.find(e => e.fontFamily === item.fontFamily) || globalFonts.find(e => e.fontFamily === item.fontFamily)}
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
          padding: '0 10px',
        }}
        icon={<ChevronDown size={16} style={{ display: 'flex' }} />}
        iconPlacement={'end'}
      >
        {activeFontItem?.name || activeFontLabel}
      </Button>
    </Popover>
  );
};
export const ALIGN_OPTIONS = ['left', 'center', 'right', 'justify'];
const TextFontFamily = observer(({ elements, store }: InputProps) => {
  // store.fonts 自定义上传的字体
  // globalFonts 全局字体
  const allFontList = store.fonts.concat(globalFonts).map(e => {
    return {
      fontFamily: e.fontFamily,
      url: e.url,
      name: e.name,
      img: e.img,
    };
  });
  // console.log('allFontList', allFontList);
  let l = elements[0].fontFamily;
  l.length > 15 && (l = l.slice(0, 15) + '...');
  // fontsList：模板中用到的字体
  const fontsList = getJSONFontFamily(store.objects);
  console.log('fontsList', fontsList);
  // 合并字体列表并按 fontFamily 去重（模板字体优先，保留靠前的那个）
  const mergedFontList = fontsList.concat({ fontFamily: '_divider' }).concat(allFontList);
  const renderFontList = [...new Map(mergedFontList.map(f => [f.fontFamily, f])).values()];
  console.log('renderFontList ---> ', renderFontList);
  return (
    <FontMenu
      fonts={renderFontList}
      activeFont={elements[0].fontFamily}
      activeFontLabel={l}
      store={store}
      onFontSelect={item => {
        console.log('fontFamily', item);
        // ui加载字体
        store.addFont(item);
        // 画布设置字体
        store.editor?.objectsHandler.setTextStyle({
          fontFamily: item.fontFamily,
        });
      }}
    />
  );
});
// 获取 fill 的唯一 key，用于比较是否真正变化
const getFillKey = (fill: any): string => {
  if (!fill) return '';
  if (typeof fill === 'string') return fill;
  if (fill.colorStops) return JSON.stringify(fill.colorStops);
  return JSON.stringify(fill);
};

const TextFill = observer(({ elements, store }: InputProps) => {
  const textbox = elements[0];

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

  // 本地状态：存储 antd Color 对象或转换后的值
  const [localColor, setLocalColor] = useState<Color>(() => convertFillToPickerValue(getSelectionFill()));
  // 追踪是否正在编辑
  const isEditingRef = useRef(false);
  // 追踪上一次的 fill key
  const prevFillKeyRef = useRef<string>(getFillKey(getSelectionFill()));

  // 监听选区变化，更新颜色显示（仅在非编辑状态下）
  useEffect(() => {
    const canvas = store.editor?.customCanvas?.canvas;
    if (!canvas) return;

    const handleSelectionChange = () => {
      if (!isEditingRef.current) {
        const fill = getSelectionFill();
        prevFillKeyRef.current = getFillKey(fill);
        setLocalColor(convertFillToPickerValue(fill));
      }
    };

    // 监听文本选区变化事件
    canvas.on('text:selection:changed', handleSelectionChange);
    // 监听编辑进入/退出
    canvas.on('text:editing:entered', handleSelectionChange);
    canvas.on('text:editing:exited', handleSelectionChange);

    return () => {
      canvas.off('text:selection:changed', handleSelectionChange);
      canvas.off('text:editing:entered', handleSelectionChange);
      canvas.off('text:editing:exited', handleSelectionChange);
    };
  }, [store.editor?.customCanvas?.canvas, getSelectionFill]);

  // 当元素变化时更新（仅在非编辑状态下）
  useEffect(() => {
    if (!isEditingRef.current) {
      const fill = getSelectionFill();
      const currentKey = getFillKey(fill);
      if (currentKey !== prevFillKeyRef.current) {
        prevFillKeyRef.current = currentKey;
        setLocalColor(convertFillToPickerValue(fill));
      }
    }
  }, [textbox, getSelectionFill]);

  // 缓存 value，避免每次渲染生成新对象
  const pickerValue = useMemo(() => localColor, [getFillKey(localColor)]);

  return (
    <ColorPicker
      value={pickerValue}
      allowClear
      mode={['single', 'gradient']}
      onOpenChange={open => {
        isEditingRef.current = open;
        if (!open) {
          // 关闭时同步最新状态
          const fill = getSelectionFill();
          prevFillKeyRef.current = getFillKey(fill);
        }
      }}
      onChange={color => {
        // 实时更新本地状态，保持 ColorPicker 的 UI 状态
        setLocalColor(color);
      }}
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
      }}
    />
  );
});
const TextFontSize = observer(({ elements, store }: InputProps) => {
  const [fontSize, setFontSize] = useState(elements[0].fontSize);

  // 同步外部变化到本地 state
  useEffect(() => {
    setFontSize(elements[0].fontSize);
  }, [elements[0]?.fontSize, store._updateFontSize]);

  const onChange: InputNumberProps['onChange'] = value => {
    if (!Number.isNaN(value)) {
      store.editor?.objectsHandler.setTextStyle({
        fontSize: Number(value),
      });
      setFontSize(Number(value));
    }
  };
  return (
    <InputNumber
      min={1}
      max={4 * store.height}
      value={Math.round(fontSize)}
      onChange={onChange}
      style={{ width: 75 }}
      styles={{
        actions: { opacity: 1, width: 24 },
      }}
    />
  );
});
const TextFontVariant = observer(({ elements, store }: InputProps) => {
  const element = elements[0];
  const [textAlign, setTextAlign] = useState(element.textAlign);
  const [fontWeight, setFontWeight] = useState(element.fontWeight);
  const [fontStyle, setFontStyle] = useState(element.fontStyle);
  const [underline, setUnderline] = useState(element.underline);
  const [linethrough, setLinethrough] = useState(element.linethrough);
  const [splitByGrapheme, setSplitByGrapheme] = useState(element.splitByGrapheme);
  useEffect(() => {
    setTextAlign(element.textAlign);
    setFontWeight(element.fontWeight);
    setFontStyle(element.fontStyle);
    setUnderline(element.underline);
    setLinethrough(element.linethrough);
    setSplitByGrapheme(element.splitByGrapheme);
  }, [element]);
  return (
    <Space.Compact>
      {/* 文本对齐 */}
      <Tooltip placement="bottom" title={translate(`toolbar.text${textAlign}`)}>
        <Button
          type="text"
          icon={
            'left' === textAlign ? (
              <TextAlignStart size={16} style={{ display: 'flex' }} />
            ) : 'center' === textAlign ? (
              <TextAlignCenter size={16} style={{ display: 'flex' }} />
            ) : 'right' === textAlign ? (
              <TextAlignEnd size={16} style={{ display: 'flex' }} />
            ) : (
              <TextAlignJustify size={16} style={{ display: 'flex' }} />
            )
          }
          onClick={() => {
            const t = (ALIGN_OPTIONS.indexOf(textAlign) + 1 + ALIGN_OPTIONS.length) % ALIGN_OPTIONS.length;
            const o = ALIGN_OPTIONS[t];
            // 让画布改
            store.editor?.objectsHandler.setTextStyle({
              textAlign: o,
            });
            // 让UI改
            setTextAlign(o);
          }}
        ></Button>
      </Tooltip>

      {/* 文本加粗 */}
      <Tooltip placement="bottom" title={translate('toolbar.textBold')}>
        <Button
          type={'bold' === fontWeight || '700' === fontWeight ? 'primary' : 'text'}
          icon={<Bold size={16} style={{ display: 'flex' }} />}
          onClick={() => {
            const t = 'bold' === fontWeight || '700' === fontWeight;
            if (t) {
              store.editor?.objectsHandler.setTextStyle({ fontWeight: 'normal' });
              setFontWeight('normal');
            } else {
              store.editor?.objectsHandler.setTextStyle({ fontWeight: 'bold' });
              setFontWeight('bold');
            }
          }}
        ></Button>
      </Tooltip>

      {/* 文本倾斜 */}
      <Tooltip placement="bottom" title={translate('toolbar.textItalic')}>
        <Button
          type={'italic' === fontStyle ? 'primary' : 'text'}
          icon={<Italic size={16} style={{ display: 'flex' }} />}
          onClick={() => {
            const t = 'italic' === fontStyle;
            if (t) {
              store.editor?.objectsHandler.setTextStyle({ fontStyle: 'normal' });
              setFontStyle('normal');
            } else {
              store.editor?.objectsHandler.setTextStyle({ fontStyle: 'italic' });
              setFontStyle('italic');
            }
          }}
        ></Button>
      </Tooltip>

      {/* 文本下划线 */}
      <Tooltip placement="bottom" title={translate('toolbar.textUnderline')}>
        <Button
          type={underline ? 'primary' : 'text'}
          icon={<Underline size={16} style={{ display: 'flex' }} />}
          onClick={() => {
            store.editor?.objectsHandler.setTextStyle({
              underline: !underline,
            });
            setUnderline(!underline);
          }}
        ></Button>
      </Tooltip>

      {/* 文本删除线 */}
      <Tooltip placement="bottom" title={translate('toolbar.textStrikethrough')}>
        <Button
          type={linethrough ? 'primary' : 'text'}
          icon={<Strikethrough size={16} style={{ display: 'flex' }} />}
          onClick={() => {
            store.editor?.objectsHandler.setTextStyle({
              linethrough: !linethrough,
            });
            setLinethrough(!linethrough);
          }}
        ></Button>
      </Tooltip>

      {/* 自动换行 */}
      <Tooltip placement="bottom" title={translate('toolbar.splitByGrapheme')}>
        <Button
          type={splitByGrapheme ? 'primary' : 'text'}
          icon={<TextWrap size={16} style={{ display: 'flex' }} />}
          onClick={() => {
            store.editor?.objectsHandler.setTextStyle({
              splitByGrapheme: !splitByGrapheme,
            });
            setSplitByGrapheme(!splitByGrapheme);
          }}
        ></Button>
      </Tooltip>
    </Space.Compact>
  );
});
const TextSpacing = observer(({ elements, store }: InputProps) => {
  const element = elements[0];
  const styles = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: '5px',
    paddingBottom: '5px',
  };
  const lh = 'number' == typeof element.lineHeight ? 100 * element.lineHeight : 120;
  const [lineHeight, setLineHeight] = useState(lh);
  const [charSpacing, setCharSpacing] = useState(element.charSpacing);

  const set = (options: any) => {
    store.editor?.objectsHandler.setTextStyle(options);
  };

  return (
    <Popover
      trigger={'click'}
      content={
        <div style={{ padding: '0 6px', width: '230px' }}>
          <div style={styles}>
            <div>{translate('toolbar.lineHeight')}</div>
            <div>
              <InputNumber
                min={50}
                max={250}
                value={Math.round(lineHeight)}
                style={{ width: 80 }}
                onChange={e => {
                  set({ lineHeight: e! / 100 });
                  setLineHeight(e!);
                }}
              />
            </div>
          </div>
          <Slider
            value={Math.round(lineHeight)}
            min={50}
            max={250}
            step={1}
            onChange={e => {
              set({ lineHeight: e! / 100 });
              setLineHeight(e);
            }}
          />
          <div style={styles}>
            <div>{translate('toolbar.letterSpacing')}</div>
            <div>
              <InputNumber
                min={-50}
                max={250}
                value={Math.round(charSpacing / 10)}
                style={{ width: 80 }}
                onChange={e => {
                  set({ charSpacing: (e ?? 0) * 10 });
                  setCharSpacing((e ?? 0) * 10);
                }}
              />
            </div>
          </div>
          <Slider
            value={Math.round(charSpacing / 10)}
            min={-50}
            max={250}
            step={1}
            onChange={e => {
              set({ charSpacing: (e ?? 0) * 10 });
              setCharSpacing((e ?? 0) * 10);
            }}
          />
        </div>
      }
    >
      <Button type="text" icon={<ListChevronsUpDown size={16} style={{ display: 'flex' }} />}></Button>
    </Popover>
  );
});

const PROPS_MAP: { [key: string]: any } = {
  TextFill: TextFill,
  TextFontFamily: TextFontFamily,
  TextFontSize: TextFontSize,
  TextFontVariant: TextFontVariant,
  TextSpacing: TextSpacing,
  TextFilters: FiltersPicker,
  TextAiWrite: TextAiWrite,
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
