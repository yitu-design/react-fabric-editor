import { useState, useEffect, useRef, type ComponentProps } from 'react';
import { observer } from 'mobx-react-lite';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Info, Instagram, Linkedin, Twitter, Video, Printer, AlertTriangle } from 'lucide-react';

import type { StoreType } from '../model/store';
import { pxToUnit, pxToUnitRounded, unitToPx } from '@/utils/unit';
import { translate } from '@/utils/l10n';

const SIZE_CATEGORIES = [
  {
    name: 'Instagram',
    icon: <Instagram size={16} />,
    sizes: [
      ['Post', 1080, 1080, 'px', <Instagram />],
      ['Story', 1080, 1920, 'px', <Instagram />],
      ['Ad', 1080, 1080, 'px', <Instagram />],
    ],
  },
  {
    name: 'LinkedIn',
    icon: <Linkedin size={16} />,
    sizes: [
      ['Post', 1200, 627, 'px', <Linkedin />],
      ['Banner', 1584, 396, 'px', <Linkedin />],
      ['Square', 1080, 1080, 'px', <Linkedin />],
    ],
  },
  {
    name: 'Twitter',
    icon: <Twitter size={16} />,
    sizes: [
      ['Post', 1600, 900, 'px', <Twitter />],
      ['Header', 1500, 500, 'px', <Twitter />],
      ['Square', 1080, 1080, 'px', <Twitter />],
    ],
  },
  {
    name: 'Video',
    icon: <Video size={16} />,
    sizes: [
      ['Full HD', 1920, 1080, 'px', <Video />],
      ['4K UHD', 3840, 2160, 'px', <Video />],
      ['Vertical HD', 1080, 1920, 'px', <Video />],
      ['Square HD', 1080, 1080, 'px', <Video />],
    ],
  },
  {
    name: 'Print',
    icon: <Printer size={16} />,
    sizes: [
      ['Invitation', 14, 14, 'cm', <Printer />],
      ['A4 Portrait', 21, 29.7, 'cm', <Printer />],
      ['A4 Landscape', 29.7, 21, 'cm', <Printer />],
      ['A3', 29.7, 42, 'cm', <Printer />],
      ['Letter Portrait', 8.5, 11, 'in', <Printer />],
      ['Letter Landscape', 11, 8.5, 'in', <Printer />],
      ['Business card', 3.5, 2, 'in', <Printer />],
      ['Poster', 18, 24, 'in', <Printer />],
    ],
  },
];

type NumericInputDelayedProps = Omit<ComponentProps<typeof Input>, 'onChange' | 'value'> & {
  value: number;
  onChange: (value: number) => void;
};

const NumericInputDelayed = ({ value, onChange, min = 0, max, ...props }: NumericInputDelayedProps) => {
  const [val, setVal] = useState(String(value));
  const valRef = useRef(String(value));
  valRef.current = val;
  const setNum = () => {
    const parsed = Number.parseFloat(valRef.current);
    if (Number.isNaN(parsed)) {
      setVal(String(value));
      return;
    }
    const next = Math.min(typeof max === 'number' ? max : Number.POSITIVE_INFINITY, Math.max(Number(min), parsed));
    setVal(String(next));
    onChange(next);
  };

  useEffect(() => {
    setVal(String(value));
  }, [value]);

  return (
    <Input
      {...props}
      type="number"
      min={min}
      max={max}
      value={val}
      onChange={event => setVal(event.currentTarget.value)}
      onBlur={setNum}
      onKeyDown={e => {
        if (e.key === 'Enter') {
          setNum();
        }
      }}
    />
  );
};

export const SizePanel = observer(({ store }: { store: StoreType }) => {
  const [isMagic, setIsMagic] = useState(true);
  const [computedWidth, setComputedWidth] = useState(store.width);
  const [computedHeight, setComputedHeight] = useState(store.height);
  const minUnit = pxToUnit({ px: 40, unit: store.unit as any, dpi: store.dpi });

  const W = store.width;
  const H = store.height;

  useEffect(() => {
    setComputedWidth(pxToUnitRounded({ px: W, unit: store.unit as any, dpi: store.dpi, precious: 0 }));
  }, [W, store.unit, store.dpi]);
  useEffect(() => {
    setComputedHeight(pxToUnitRounded({ px: H, unit: store.unit as any, dpi: store.dpi, precious: 0 }));
  }, [H, store.unit, store.dpi]);

  return (
    <div className="no-scrollbar h-full overflow-auto pr-[3px]">
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
      <div className="pb-[15px]">
        <div className="mt-2 mb-6 flex items-center justify-between">
          <div className="flex items-center">
            <span>{translate('sidePanel.useMagicResize')}</span>
            <Tooltip>
              <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
                <Button variant="ghost" size="icon-sm" aria-label={translate('sidePanel.magicResizeDescription')}>
                  <Info size={16} />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{translate('sidePanel.magicResizeDescription')}</TooltipContent>
            </Tooltip>
          </div>
          <Switch checked={isMagic} onCheckedChange={setIsMagic} aria-label={translate('sidePanel.useMagicResize')} />
        </div>
        <div className="grid grid-cols-2 items-center gap-2">
          <span>{`${translate('sidePanel.width')} (${store.unit})`}</span>
          <NumericInputDelayed
            min={minUnit}
            value={computedWidth}
            onChange={(e: number) => {
              e || (e = computedWidth);
              setComputedWidth(e);
            }}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 items-center gap-2 pb-[15px]">
        <span>{`${translate('sidePanel.height')} (${store.unit})`}</span>
        <NumericInputDelayed
          min={minUnit}
          value={computedHeight}
          onChange={(e: number) => {
            e || (e = computedHeight);
            setComputedHeight(e);
          }}
        />
      </div>
      <div className="grid grid-cols-2 items-center gap-2 pb-[15px]">
        <span>{translate('sidePanel.units')}</span>
        <Select
          value={store.unit}
          onValueChange={value => {
            if (!value) return;
            store.setUnit({
              unit: value,
              dpi: store.dpi,
            });
          }}
        >
          <SelectTrigger className="w-full" aria-label={translate('sidePanel.units')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="px">px</SelectItem>
            <SelectItem value="cm">cm</SelectItem>
            <SelectItem value="mm">mm</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 items-center gap-2 pb-[15px]">
        <span>{translate('sidePanel.dpi')}</span>
        <NumericInputDelayed
          min={1}
          max={1200}
          value={store.dpi}
          onChange={(value: number) => {
            if (value) {
              store.setUnit({ unit: store.unit, dpi: value });
            }
          }}
        />
      </div>
      <div className="pb-[15px]">
        <Button
          className="w-full"
          onClick={() => {
            const newWidth = unitToPx({ unitVal: computedWidth, dpi: store.dpi, unit: store.unit });
            const newHeight = unitToPx({ unitVal: computedHeight, dpi: store.dpi, unit: store.unit });
            if (newWidth === store.width && newHeight === store.height) return;
            store.setSize({ width: newWidth, height: newHeight, useMagic: isMagic });
            store.editor?.historyHandler.save('update');
          }}
        >
          {translate('sidePanel.resize')}
        </Button>
      </div>
      {store.isOverExportThreshold && (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-400">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>
            画布超过 8000 px，PNG/JPEG 导出可能失败。建议导出 SVG，或使用服务端渲染方案。
          </span>
        </div>
      )}
      {SIZE_CATEGORIES.map(item => {
        return (
          <div key={item.name}>
            <div className="flex items-center gap-1.5 py-[15px] font-semibold">
              {item.icon}
              {item.name}
            </div>
            <div className="mb-2.5 grid grid-cols-3 gap-2">
              {item.sizes.map(size => {
                const [name, width, height, unit, icon] = size;
                return (
                  <Button
                    variant="ghost"
                    key={name as string}
                    className="h-20 w-full max-w-[103px] flex-col items-center justify-center gap-1 text-center text-[13px] [&_svg]:size-6"
                    onClick={() => {
                      const newWidth = unitToPx({ unitVal: width, dpi: store.dpi, unit: unit });
                      const newHeight = unitToPx({ unitVal: height, dpi: store.dpi, unit: unit });
                      if (newHeight === store.height && newWidth === store.width) return;
                      store.setUnit({ unit: unit, dpi: store.dpi });
                      store.setSize({ width: newWidth, height: newHeight, useMagic: isMagic });
                      store.editor?.historyHandler.save('update');
                    }}
                  >
                    {icon}
                    <span className="text-xs">{name}</span>
                    <span className="text-[0.7rem] text-muted-foreground">
                      {width}x{height} {unit}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
});
