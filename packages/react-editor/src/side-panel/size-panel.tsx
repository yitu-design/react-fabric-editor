import { useState, useEffect, useRef, type ComponentProps } from 'react';
import { observer } from 'mobx-react-lite';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Info, Instagram, Linkedin, Twitter, Video, Printer, AlertTriangle } from 'lucide-react';

import type { StoreType } from '../model/store';
import { useActivePage, useEditorState } from '../hooks';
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
    if (!Number.isFinite(parsed)) {
      setVal(String(value));
      return;
    }
    const next = Math.min(typeof max === 'number' ? max : Number.POSITIVE_INFINITY, Math.max(Number(min), parsed));
    setVal(String(next));
    if (next !== value) onChange(next);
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
  const page = useActivePage(store);
  const documentUnit = useEditorState(state => state.document.unit, store);
  const dpi = useEditorState(state => state.document.dpi ?? 72, store);
  const unit = documentUnit === 'cm' || documentUnit === 'mm' || documentUnit === 'in' ? documentUnit : 'px';
  const minUnit = pxToUnit({ px: 100, unit, dpi });
  const maxUnit = pxToUnit({ px: 8000, unit, dpi });
  const [isMagic, setIsMagic] = useState(true);
  const [widthDraft, setWidthDraft] = useState<number>();
  const [heightDraft, setHeightDraft] = useState<number>();

  useEffect(() => {
    setWidthDraft(undefined);
    setHeightDraft(undefined);
  }, [page.id, page.width, page.height, unit, dpi]);

  const resize = (width: number, height: number, nextUnit = unit) => {
    // 与 updatePage 保持一致，预设和手动输入都按最终像素尺寸计算。
    const limit = (px: number) => Math.min(8000, Math.max(100, Math.round(px)));
    const size = { width: limit(width), height: limit(height), unit: nextUnit, dpi };
    const unchanged = size.width === page.width && size.height === page.height;
    if (unchanged && nextUnit === unit) return;
    if (!isMagic || unchanged || !page.children.length) {
      store.setSize(size);
      return;
    }

    // 等比适配到新页面，保持组内坐标和旋转。尺寸、单位、元素变换一起撤销。
    const ratio = Math.min(size.width / page.width, size.height / page.height);
    store.editor.transaction(tx => {
      tx.setDocumentSettings({ unit: nextUnit, dpi });
      tx.updatePage(page.id, { width: size.width, height: size.height });
      for (const el of page.children) {
        if (el.locked) continue;
        tx.updateElement(
          el.id,
          {
            x: (el.x + el.width / 2 - page.width / 2) * ratio + (size.width - el.width) / 2,
            y: (el.y + el.height / 2 - page.height / 2) * ratio + (size.height - el.height) / 2,
            scaleX: el.scaleX * ratio,
            scaleY: el.scaleY * ratio,
          },
          page.id
        );
      }
    });
  };

  const displayWidth = widthDraft ?? pxToUnitRounded({ px: page.width, unit, dpi });
  const displayHeight = heightDraft ?? pxToUnitRounded({ px: page.height, unit, dpi });
  const isOverExportThreshold = page.width > 8000 || page.height > 8000;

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
          <span>{`${translate('sidePanel.width')} (${unit})`}</span>
          <NumericInputDelayed min={minUnit} max={maxUnit} step="any" value={displayWidth} onChange={setWidthDraft} />
        </div>
      </div>
      <div className="grid grid-cols-2 items-center gap-2 pb-[15px]">
        <span>{`${translate('sidePanel.height')} (${unit})`}</span>
        <NumericInputDelayed min={minUnit} max={maxUnit} step="any" value={displayHeight} onChange={setHeightDraft} />
      </div>
      <div className="grid grid-cols-2 items-center gap-2 pb-[15px]">
        <span>{translate('sidePanel.units')}</span>
        <Select
          value={unit}
          onValueChange={value => {
            if (!value) return;
            store.setUnit({ unit: value, dpi });
          }}
        >
          <SelectTrigger className="w-full" aria-label={translate('sidePanel.units')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="px">px</SelectItem>
            <SelectItem value="cm">cm</SelectItem>
            <SelectItem value="mm">mm</SelectItem>
            <SelectItem value="in">in</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 items-center gap-2 pb-[15px]">
        <span>{translate('sidePanel.dpi')}</span>
        <NumericInputDelayed
          min={1}
          max={1200}
          value={dpi}
          onChange={(value: number) => {
            if (value) {
              store.setUnit({ unit, dpi: value });
            }
          }}
        />
      </div>
      <div className="pb-[15px]">
        <Button
          className="w-full"
          onClick={() => {
            const newWidth = unitToPx({ unitVal: displayWidth, dpi, unit });
            const newHeight = unitToPx({ unitVal: displayHeight, dpi, unit });
            resize(newWidth, newHeight);
          }}
        >
          {translate('sidePanel.resize')}
        </Button>
      </div>
      {isOverExportThreshold && (
        <div className="mb-4 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-400">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>画布超过 8000 px，PNG/JPEG 导出可能失败。建议导出 SVG，或使用服务端渲染方案。</span>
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
                const [name, width, height, presetUnit, icon] = size;
                const nextUnit = presetUnit === 'cm' || presetUnit === 'mm' || presetUnit === 'in' ? presetUnit : 'px';
                return (
                  <Button
                    variant="ghost"
                    key={name as string}
                    className="h-20 w-full max-w-[103px] flex-col items-center justify-center gap-1 text-center text-[13px] [&_svg]:size-6"
                    onClick={() => {
                      const newWidth = unitToPx({ unitVal: width, dpi, unit: nextUnit });
                      const newHeight = unitToPx({ unitVal: height, dpi, unit: nextUnit });
                      resize(newWidth, newHeight, nextUnit);
                    }}
                  >
                    {icon}
                    <span className="text-xs">{name}</span>
                    <span className="text-[0.7rem] text-muted-foreground">
                      {width}x{height} {presetUnit}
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
