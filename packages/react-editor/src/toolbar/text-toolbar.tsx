import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import {
  applyTextStyle,
  collectFontFamilies,
  getTextStyle,
  isTextToggleOn,
  type FontOption,
  type TextElement,
  type TextStylePatch,
  type TextStyleSnapshot,
  type TextToggle,
} from '@ydesign/core/headless';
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
import { Button, buttonVariants } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { globalFonts, type FONT } from '@/utils/fonts';
import { translate } from '@/utils/l10n';
import { useEditorState, useLeafSelection, useOverlay, useSelection } from '../hooks';
import type { StoreType } from '../model/store';
import { extendToolbar, ElementContainer } from './element-container';
import { FiltersPicker } from './filters-picker';
import { PaintPicker, StyleNumberInput, updateSelectedGroups } from './selection-style';

type SlotProps = {
  elements: TextElement[];
  element: TextElement;
  store: StoreType;
};
type PageProps = {
  store: StoreType;
  components?: Record<string, ComponentType<SlotProps>>;
};
type InputProps = SlotProps & {
  snapshot: TextStyleSnapshot;
  setStyle: (patch: TextStylePatch) => void;
  isActive: (toggle: TextToggle) => boolean;
  toggleStyle: (toggle: TextToggle) => void;
};

const FontImg = styled.img`
  .dark & {
    filter: invert(1);
  }
`;

type FontItemProps = {
  item: FONT;
  active: boolean;
  store: StoreType;
  onSelect: () => void;
};

function FontItem({ item, active, store, onSelect }: FontItemProps) {
  const [failed, setFailed] = useState(false);
  const { fontFamily, img } = item;
  const showImage = img && !failed;
  useEffect(() => {
    // 仅对列表中可见且没有预览图的字体请求加载；失败时保留字体名称。
    if (!showImage) void store.editor.commands.loadFont(fontFamily).catch(() => {});
  }, [store, fontFamily, showImage]);
  return (
    <Button
      variant={active ? 'secondary' : 'ghost'}
      className="w-full justify-start"
      style={{ fontFamily: JSON.stringify(fontFamily) }}
      onClick={onSelect}
    >
      {showImage ? <FontImg alt={fontFamily} src={img} onError={() => setFailed(true)} /> : item.name || fontFamily}
    </Button>
  );
}

function TextFontFamily({ store, snapshot, setStyle }: InputProps) {
  const [keyword, setKeyword] = useState('');
  const [open, setOpen] = useState(false);
  const document = useEditorState(s => s.document, store);
  const activeFont = snapshot.mixed.includes('fontFamily') ? '' : snapshot.style.fontFamily;
  const used = useMemo(() => collectFontFamilies(document.pages.flatMap(page => page.children)), [document]);
  const options: FontOption[] = store.editor.commands.getFonts();
  const fonts = new Map<string, FONT>();
  // 优先显示文档内的字体，保留运行时追加到公共目录的字体资源。
  for (const font of [...document.fonts, ...globalFonts]) {
    if (!fonts.has(font.fontFamily)) fonts.set(font.fontFamily, font);
  }
  for (const { fontFamily, name, img } of options) {
    if (!fonts.has(fontFamily)) fonts.set(fontFamily, { fontFamily, name, img });
  }
  for (const fontFamily of used) {
    if (!fonts.has(fontFamily)) fonts.set(fontFamily, { fontFamily });
  }
  const activeLabel = fonts.get(activeFont)?.name || (activeFont.length > 15 ? `${activeFont.slice(0, 15)}...` : activeFont) || '混合';
  const query = keyword.trim().toLowerCase();
  const inUse: FONT[] = [];
  const other: FONT[] = [];
  for (const font of fonts.values()) {
    if (!`${font.name ?? ''} ${font.fontFamily}`.toLowerCase().includes(query)) continue;
    (used.has(font.fontFamily) ? inUse : other).push(font);
  }
  const items = inUse.length && other.length ? [...inUse, null, ...other] : [...inUse, ...other];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(buttonVariants({ variant: 'ghost', className: 'mr-1 max-h-[30px] max-w-48 gap-1.5 overflow-hidden px-2.5' }))}
        style={{ fontFamily: activeFont ? JSON.stringify(activeFont) : undefined }}
        aria-label={activeLabel}
      >
        <span className="truncate">{activeLabel}</span>
        <ChevronDown size={16} />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[272px] p-2">
        <div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="search" className="pl-8" placeholder="搜索字体" aria-label="搜索字体" value={keyword} onChange={e => setKeyword(e.target.value)} />
          </div>
          <div className="pt-2.5">
            <FixedSizeList itemCount={items.length} itemSize={32} width={255} height={Math.min(400, 30 * items.length) + 10}>
              {({ index, style }) => {
                const item = items[index];
                return (
                  <div style={{ ...style, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {item ? (
                      <FontItem
                        key={item.fontFamily}
                        item={item}
                        active={activeFont === item.fontFamily}
                        store={store}
                        onSelect={() => {
                          const { fontFamily } = item;
                          // 插件目录内的字体会在应用时自动写入文档，动态加入的字体需显式注册。
                          if ((item.url || item.styles?.length) && !options.some(font => font.fontFamily === fontFamily && font.source !== 'external')) {
                            store.editor.commands.addFont(item);
                          }
                          setStyle({ fontFamily });
                          setOpen(false);
                        }}
                      />
                    ) : (
                      <Separator />
                    )}
                  </div>
                );
              }}
            </FixedSizeList>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TextFill({ element, snapshot, setStyle }: InputProps) {
  return <PaintPicker key={element.id} value={snapshot.style.fill} onChange={fill => setStyle({ fill })} />;
}

function TextFontSize({ store, snapshot, setStyle }: InputProps) {
  const height = useEditorState(s => s.document.pages.find(page => page.id === s.session.activePageId)?.height, store);
  return (
    <StyleNumberInput
      label="字号"
      min={1}
      max={height ? 4 * height : 1000}
      value={Math.round(snapshot.style.fontSize)}
      mixed={snapshot.mixed.includes('fontSize')}
      className="w-[75px]"
      onChange={fontSize => setStyle({ fontSize })}
    />
  );
}

const TextStyleButton = ({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: ReactNode }) => (
  <Tooltip>
    <TooltipTrigger
      delay={0}
      className={cn(buttonVariants({ variant: active ? 'secondary' : 'ghost', size: 'icon' }))}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </TooltipTrigger>
    <TooltipContent side="bottom">{label}</TooltipContent>
  </Tooltip>
);

export const ALIGN_OPTIONS: NonNullable<TextElement['textAlign']>[] = ['left', 'center', 'right', 'justify'];
const ALIGN_ICONS = { left: TextAlignStart, center: TextAlignCenter, right: TextAlignEnd, justify: TextAlignJustify };
const TOGGLES = [
  ['bold', 'toolbar.textBold', Bold],
  ['italic', 'toolbar.textItalic', Italic],
  ['underline', 'toolbar.textUnderline', Underline],
  ['linethrough', 'toolbar.textStrikethrough', Strikethrough],
] as const;

function TextFontVariant({ snapshot, isActive, toggleStyle, setStyle }: InputProps) {
  const { textAlign, splitByGrapheme } = snapshot.style;
  const AlignIcon = ALIGN_ICONS[textAlign];
  return (
    <ButtonGroup>
      <TextStyleButton
        label={translate(`toolbar.text${textAlign}`)}
        onClick={() => setStyle({ textAlign: ALIGN_OPTIONS[(ALIGN_OPTIONS.indexOf(textAlign) + 1) % ALIGN_OPTIONS.length] })}
      >
        <AlignIcon size={16} />
      </TextStyleButton>
      {TOGGLES.map(([toggle, label, Icon]) => (
        <TextStyleButton key={toggle} label={translate(label)} active={isActive(toggle)} onClick={() => toggleStyle(toggle)}>
          <Icon size={16} />
        </TextStyleButton>
      ))}
      <TextStyleButton
        label={translate('toolbar.splitByGrapheme')}
        active={splitByGrapheme}
        onClick={() => setStyle({ splitByGrapheme: !splitByGrapheme })}
      >
        <TextWrap size={16} />
      </TextStyleButton>
    </ButtonGroup>
  );
}

function TextSpacing({ snapshot, setStyle }: InputProps) {
  const { lineHeight, charSpacing } = snapshot.style;
  const rows = [
    {
      id: 'text-line-height',
      label: translate('toolbar.lineHeight'),
      min: 50,
      value: Math.round(lineHeight * 100),
      onChange: (value: number) => setStyle({ lineHeight: value / 100 }),
    },
    {
      id: 'text-letter-spacing',
      label: translate('toolbar.letterSpacing'),
      min: -50,
      value: Math.round(charSpacing / 10),
      onChange: (value: number) => setStyle({ charSpacing: value * 10 }),
    },
  ];
  return (
    <Popover>
      <PopoverTrigger className={cn(buttonVariants({ variant: 'ghost', size: 'icon' }))} aria-label={rows.map(row => row.label).join(' / ')}>
        <ListChevronsUpDown size={16} />
      </PopoverTrigger>
      <PopoverContent align="center" className="w-64 space-y-4">
        {rows.map(row => (
          <div key={row.id} className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <label className="text-sm font-medium" htmlFor={row.id}>
                {row.label}
              </label>
              <StyleNumberInput {...row} max={250} className="w-20 text-right tabular-nums" />
            </div>
            <Slider
              value={row.value}
              min={row.min}
              max={250}
              step={1}
              aria-label={row.label}
              onValueChange={value => row.onChange(typeof value === 'number' ? value : value[0])}
            />
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

const PROPS_MAP: Record<string, ComponentType<InputProps>> = {
  TextFill,
  TextFontFamily,
  TextFontSize,
  TextFontVariant,
  TextSpacing,
  TextFilters: FiltersPicker,
};

export function TextToolbar({ store, components = {} }: PageProps) {
  const { elements: roots } = useSelection(store);
  const elements = useLeafSelection(store).filter(el => el.type === 'text');
  const editing = useOverlay(store)?.textEditing;
  if (!elements.length) return null;
  const rangeOf = (element: TextElement) => (editing?.elementId === element.id ? editing : null);
  const snapshots = elements.map(element => getTextStyle(element, rangeOf(element)));
  const snapshot = snapshots[0];
  const isActive = (toggle: TextToggle) => snapshots.every(style => isTextToggleOn(style, toggle));
  const setStyle = (patch: TextStylePatch) => {
    if (roots.some(root => root.type === 'text')) store.editor.commands.setTextStyle(patch);
    updateSelectedGroups(store, roots, element => {
      if (element.type !== 'text') return element;
      const update = applyTextStyle(element, patch, rangeOf(element));
      return update ? { ...element, ...update } : element;
    });
  };
  const toggleStyle = (toggle: TextToggle) => {
    if (!roots.some(root => root.type === 'group')) {
      store.editor.commands.toggleTextStyle(toggle);
      return;
    }
    // 组内和顶层的文字须按同一个“是否全部开启”结果切换。
    const on = !isActive(toggle);
    if (toggle === 'bold') setStyle({ fontWeight: on ? 'bold' : 'normal' });
    else if (toggle === 'italic') setStyle({ fontStyle: on ? 'italic' : 'normal' });
    else setStyle({ [toggle]: on });
  };
  const items = extendToolbar({ type: 'text', usedItems: Object.keys(PROPS_MAP), components });
  const props = { store, elements, element: elements[0] };

  return (
    <div
      style={{ display: 'contents' }}
      onMouseDown={event => {
        // 点击按钮不打断画布上的文字输入和范围选区；数值框、搜索框仍可获得焦点。
        if (editing && !(event.target as Element).closest('input, textarea, select, [contenteditable]')) event.preventDefault();
      }}
    >
      <ElementContainer
        items={items}
        itemRender={(name: string) => {
          const Custom = components[name];
          if (Custom) return <Custom key={name} {...props} />;
          const Control = PROPS_MAP[name];
          return Control && <Control key={name} {...props} snapshot={snapshot} setStyle={setStyle} isActive={isActive} toggleStyle={toggleStyle} />;
        }}
      />
    </div>
  );
}

export default TextToolbar;
