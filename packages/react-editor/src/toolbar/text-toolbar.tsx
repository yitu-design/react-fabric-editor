import { observer } from 'mobx-react-lite';
import { useEffect, useState, useCallback, useRef, useMemo, type CSSProperties, type ReactNode } from 'react';
import type { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';
import { ColorPicker, type ColorGenInput } from '@/components/ui/color-picker';
import { Button, buttonVariants } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Textbox, cssGradient2FabricGradient } from '@ydesign/core/legacy';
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
  Search,
} from 'lucide-react';
import { FixedSizeList } from 'react-window';
import styled from 'styled-components';

import { FiltersPicker } from './filters-picker';

import { cn } from '@/lib/utils';
import { translate } from '@/utils/l10n';

import type { FONT } from '@/utils/fonts';

type Color = ColorGenInput;

const FontImg = styled.img`
  .dark & {
    filter: invert(1);
  }
`;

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
    return <Separator />;
  }

  // const m = custom ? fontFamily : fontFamily;

  return (
    <Button
      variant={modifiers.active ? 'secondary' : 'ghost'}
      className="w-full justify-start"
      style={{ fontFamily: `"${fontFamily}"` }}
      onClick={() => handleClick(fontFamily)}
      disabled={modifiers.disabled}
    >
      <FontImg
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
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        type="search"
        className="pl-8"
        placeholder={defaultValue}
        aria-label={defaultValue}
        onChange={e => {
          onChange(e.target.value);
        }}
      />
    </div>
  );
};
const FontMenu = ({ store, fonts, activeFont, activeFontLabel, onFontSelect }: FontMenuProps) => {
  const [keyword, setKeyword] = useState('');
  const [open, setOpen] = useState(false);
  const filteredFonts = fonts.filter(font => {
    const name = font.name || font.fontFamily;
    return name.toLowerCase().includes(keyword.toLowerCase());
  });
  const activeFontItem = fonts.find(e => e.fontFamily === activeFont);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          buttonVariants({
            variant: 'ghost',
            className: 'mr-1 max-h-[30px] max-w-48 gap-1.5 overflow-hidden px-2.5',
          })
        )}
        style={{ fontFamily: `"${activeFont}"` }}
        aria-label={activeFontItem?.name || activeFontLabel}
      >
        <span className="truncate">{activeFontItem?.name || activeFontLabel}</span>
        <ChevronDown size={16} />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[272px] p-2">
        <div>
          <FontSearch defaultValue={'搜索字体'} onChange={value => setKeyword(value ?? '')} />
          <div className="pt-2.5">
            <FixedSizeList itemCount={filteredFonts.length} itemSize={32} width={255} height={Math.min(400, 30 * filteredFonts.length) + 10}>
              {({ index, style }) => {
                const item = filteredFonts[index];
                return (
                  <div
                    style={
                      {
                        ...style,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      } as CSSProperties
                    }
                  >
                    <FontItem
                      key={item.fontFamily}
                      fontFamily={item.fontFamily}
                      modifiers={{ active: activeFont === item.fontFamily }}
                      handleClick={() => {
                        onFontSelect(item);
                        setOpen(false);
                      }}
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
      </PopoverContent>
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

  const onChange = (value: number | null) => {
    if (value != null && !Number.isNaN(value)) {
      store.editor?.objectsHandler.setTextStyle({
        fontSize: value,
      });
      setFontSize(value);
    }
  };
  return (
    <Input
      type="number"
      min={1}
      max={4 * store.height}
      value={Math.round(fontSize)}
      className="w-[75px]"
      aria-label="字号"
      onChange={event => onChange(event.currentTarget.valueAsNumber)}
    />
  );
});

const TextStyleButton = ({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: ReactNode }) => (
  <Tooltip>
    <TooltipTrigger
      delay={0}
      className={cn(
        buttonVariants({
          variant: active ? 'secondary' : 'ghost',
          size: 'icon',
        })
      )}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </TooltipTrigger>
    <TooltipContent side="bottom">{label}</TooltipContent>
  </Tooltip>
);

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
    <ButtonGroup>
      <TextStyleButton
        label={translate(`toolbar.text${textAlign}`)}
        onClick={() => {
          const t = (ALIGN_OPTIONS.indexOf(textAlign) + 1 + ALIGN_OPTIONS.length) % ALIGN_OPTIONS.length;
          const o = ALIGN_OPTIONS[t] as 'left' | 'center' | 'right' | 'justify';
          store.editor?.objectsHandler.setTextStyle({ textAlign: o });
          setTextAlign(o);
        }}
      >
        {'left' === textAlign ? (
          <TextAlignStart size={16} />
        ) : 'center' === textAlign ? (
          <TextAlignCenter size={16} />
        ) : 'right' === textAlign ? (
          <TextAlignEnd size={16} />
        ) : (
          <TextAlignJustify size={16} />
        )}
      </TextStyleButton>

      <TextStyleButton
        label={translate('toolbar.textBold')}
        active={'bold' === fontWeight || '700' === fontWeight}
        onClick={() => {
          const nextValue = 'bold' === fontWeight || '700' === fontWeight ? 'normal' : 'bold';
          store.editor?.objectsHandler.setTextStyle({ fontWeight: nextValue });
          setFontWeight(nextValue);
        }}
      >
        <Bold size={16} />
      </TextStyleButton>

      <TextStyleButton
        label={translate('toolbar.textItalic')}
        active={'italic' === fontStyle}
        onClick={() => {
          const nextValue = 'italic' === fontStyle ? 'normal' : 'italic';
          store.editor?.objectsHandler.setTextStyle({ fontStyle: nextValue });
          setFontStyle(nextValue);
        }}
      >
        <Italic size={16} />
      </TextStyleButton>

      <TextStyleButton
        label={translate('toolbar.textUnderline')}
        active={underline}
        onClick={() => {
          store.editor?.objectsHandler.setTextStyle({ underline: !underline });
          setUnderline(!underline);
        }}
      >
        <Underline size={16} />
      </TextStyleButton>

      <TextStyleButton
        label={translate('toolbar.textStrikethrough')}
        active={linethrough}
        onClick={() => {
          store.editor?.objectsHandler.setTextStyle({ linethrough: !linethrough });
          setLinethrough(!linethrough);
        }}
      >
        <Strikethrough size={16} />
      </TextStyleButton>

      <TextStyleButton
        label={translate('toolbar.splitByGrapheme')}
        active={splitByGrapheme}
        onClick={() => {
          store.editor?.objectsHandler.setTextStyle({ splitByGrapheme: !splitByGrapheme });
          setSplitByGrapheme(!splitByGrapheme);
        }}
      >
        <TextWrap size={16} />
      </TextStyleButton>
    </ButtonGroup>
  );
});
const TextSpacing = observer(({ elements, store }: InputProps) => {
  const element = elements[0];
  const lh = 'number' == typeof element.lineHeight ? 100 * element.lineHeight : 120;
  const [lineHeight, setLineHeight] = useState(lh);
  const [charSpacing, setCharSpacing] = useState(element.charSpacing);

  const set = (options: any) => {
    store.editor?.objectsHandler.setTextStyle(options);
  };

  return (
    <Popover>
      <PopoverTrigger
        className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }))}
        aria-label={`${translate('toolbar.lineHeight')} / ${translate('toolbar.letterSpacing')}`}
      >
        <ListChevronsUpDown size={16} />
      </PopoverTrigger>
      <PopoverContent align="center" className="w-64 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label className="text-sm font-medium" htmlFor="text-line-height">
              {translate('toolbar.lineHeight')}
            </label>
            <Input
              id="text-line-height"
              type="number"
              className="w-20 text-right tabular-nums"
              min={50}
              max={250}
              value={Math.round(lineHeight)}
              onChange={event => {
                const value = event.currentTarget.valueAsNumber;
                if (Number.isNaN(value)) return;
                set({ lineHeight: value / 100 });
                setLineHeight(value);
              }}
            />
          </div>
          <Slider
            value={Math.round(lineHeight)}
            min={50}
            max={250}
            step={1}
            aria-label={translate('toolbar.lineHeight')}
            onValueChange={value => {
              const nextValue = Array.isArray(value) ? value[0] : value;
              set({ lineHeight: nextValue / 100 });
              setLineHeight(nextValue);
            }}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <label className="text-sm font-medium" htmlFor="text-letter-spacing">
              {translate('toolbar.letterSpacing')}
            </label>
            <Input
              id="text-letter-spacing"
              type="number"
              className="w-20 text-right tabular-nums"
              min={-50}
              max={250}
              value={Math.round(charSpacing / 10)}
              onChange={event => {
                const value = event.currentTarget.valueAsNumber;
                if (Number.isNaN(value)) return;
                set({ charSpacing: value * 10 });
                setCharSpacing(value * 10);
              }}
            />
          </div>
          <Slider
            value={Math.round(charSpacing / 10)}
            min={-50}
            max={250}
            step={1}
            aria-label={translate('toolbar.letterSpacing')}
            onValueChange={value => {
              const nextValue = Array.isArray(value) ? value[0] : value;
              set({ charSpacing: nextValue * 10 });
              setCharSpacing(nextValue * 10);
            }}
          />
        </div>
      </PopoverContent>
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
};

export const TextToolbar = observer(({ store, components }: PageProps) => {
  const selectedElements = store.selectedElements;
  const keys = ['TextFill', 'TextFontFamily', 'TextFontSize', 'TextFontVariant', 'TextSpacing', 'TextFilters'];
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
