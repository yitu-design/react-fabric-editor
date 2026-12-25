import {
  applyTextStyle,
  getTextStyle,
  type DesignElement,
  type ImageElement,
  type ShadowStyle,
  type TextStylePatch,
  type TextStyleSnapshot,
} from '@ydesign/core/headless';
import { observer } from 'mobx-react-lite';
import { Sparkles } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { ColorPicker } from '@/components/ui/color-picker';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { translate } from '@/utils/l10n';
import { useOverlay, useSelection } from '../hooks';
import type { StoreType } from '../model/store';
import { IMAGE_FILTERS, updateImageFilters, type ImageFilterControl } from '../utils/filters';

type Props = {
  elements?: DesignElement[];
  element?: DesignElement;
  store: StoreType;
  snapshot?: TextStyleSnapshot;
  setStyle?: (patch: TextStylePatch) => void;
};
type NumberProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onValueChange: (value: number) => void;
};

const NumericInput = ({ label, value, min, max, step, onValueChange }: NumberProps) => (
  <Input
    type="number"
    className="w-16 text-right tabular-nums"
    value={value}
    min={min}
    max={max}
    step={step}
    aria-label={label}
    onChange={event => {
      const next = event.currentTarget.valueAsNumber;
      if (Number.isFinite(next)) onValueChange(Math.max(min, Math.min(max, next)));
    }}
  />
);

const ValueSlider = ({ label, onValueChange, ...props }: NumberProps & { className?: string }) => (
  <Slider {...props} aria-label={label} onValueChange={value => onValueChange(typeof value === 'number' ? value : value[0])} />
);

type ToggleProps = { label: string; checked: boolean; onChange: (checked: boolean) => void };
const EffectToggle = ({ label, checked, onChange }: ToggleProps) => (
  <div className="flex w-full items-center justify-between">
    <span className="text-sm font-medium">{label}</span>
    <Switch checked={checked} aria-label={label} onCheckedChange={onChange} />
  </div>
);

const ImageFilters = observer(({ images, store }: { images: ImageElement[]; store: StoreType }) => {
  const { commands } = store.editor;
  const changeFilter = (control: ImageFilterControl, value: number | null) => {
    // 每张图从自己的滤镜栈计算，避免把首张图的其它效果复制给整个选区。
    for (const image of images) {
      const previous = image.filters ?? [];
      const filters = updateImageFilters(previous, control, value);
      if (filters === previous) continue;
      if ('applyImageFilters' in commands) commands.applyImageFilters(image.id, filters);
      else commands.updateElement(image.id, { filters });
    }
  };

  return IMAGE_FILTERS.map(control => {
    const { type, key, initial, min, max, step } = control;
    const filter = images[0].filters?.find(item => item.type === type);
    const label = translate(`toolbar.${control.label}`);
    const props: NumberProps = {
      label,
      min,
      max,
      step,
      value: filter?.[key] ?? (type === 'Blur' ? 0.3 : initial),
      onValueChange: value => changeFilter(control, value),
    };
    return (
      <div key={type} className="space-y-2 px-1.5 py-2">
        <EffectToggle label={label} checked={!!filter} onChange={checked => changeFilter(control, checked ? initial : null)} />
        {filter && (
          <div className="flex w-full items-center gap-2.5">
            <ValueSlider {...props} className="flex-1" />
            <NumericInput {...props} />
          </div>
        )}
      </div>
    );
  });
});

type StrokePatch = { stroke?: string; strokeWidth?: number };
type StrokeProps = { style: ImageElement | TextStyleSnapshot['style']; setStroke: (patch: StrokePatch) => void };

const StrokeControls = observer(({ style, setStroke }: StrokeProps) => {
  const text = 'fontSize' in style;
  const { stroke, strokeWidth = 0 } = style;
  const label = translate(text ? 'toolbar.textStroke' : 'toolbar.imageStroke');
  const color = (typeof stroke === 'string' ? stroke : stroke?.stops[0]?.color) ?? (text ? 'red' : '#000000');
  const widthProps: NumberProps = {
    label,
    min: 1,
    max: text ? Math.max(1, Math.round(style.fontSize / 2)) : 50,
    value: strokeWidth,
    onValueChange: width => setStroke({ strokeWidth: width }),
  };
  return (
    <div className="space-y-2 px-1.5 py-2">
      <EffectToggle
        label={label}
        checked={strokeWidth > 0}
        onChange={checked => setStroke(checked ? { stroke: color, strokeWidth: text ? Math.min(10, widthProps.max) : 6 } : { strokeWidth: 0 })}
      />
      {strokeWidth > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <ColorPicker
              placement="top-start"
              value={color}
              onChange={value => setStroke({ stroke: text ? value.toCssString() : value.toHexString() })}
            />
            <NumericInput {...widthProps} />
          </div>
          {!text && <ValueSlider {...widthProps} />}
        </div>
      )}
    </div>
  );
});

const DEFAULT_SHADOW: ShadowStyle = { offsetX: 15, offsetY: 15, blur: 25, color: 'rgba(0,0,0,0.45)' };

type ShadowProps = { shadow?: ShadowStyle; setShadow: (value: ShadowStyle | null) => void };

const ShadowControls = observer(({ shadow, setShadow }: ShadowProps) => {
  return (
    <>
      <div className="px-1.5 py-2">
        <EffectToggle label={translate('toolbar.shadow')} checked={!!shadow} onChange={checked => setShadow(checked ? DEFAULT_SHADOW : null)} />
      </div>
      {shadow && (
        <div className="space-y-4 px-1.5 pb-2">
          {(['blur', 'offsetX', 'offsetY'] as const).map(key => {
            const props: NumberProps = {
              label: translate(`toolbar.${key}`),
              value: shadow[key],
              min: key === 'blur' ? 0 : -50,
              max: 50,
              onValueChange: value => setShadow({ ...shadow, [key]: value }),
            };
            return (
              <div key={key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">{props.label}</span>
                  <NumericInput {...props} />
                </div>
                <ValueSlider {...props} />
              </div>
            );
          })}
          <div className="flex items-center justify-between">
            <span className="text-sm">{translate('toolbar.color')}</span>
            <ColorPicker
              placement="top-start"
              defaultFormat="rgb"
              value={shadow.color}
              onChange={value => setShadow({ ...shadow, color: value.toRgbString() })}
            />
          </div>
        </div>
      )}
    </>
  );
});

export const FiltersPicker = observer(({ element, elements, store, snapshot, setStyle }: Props) => {
  const { elements: roots } = useSelection(store);
  const editing = useOverlay(store)?.textEditing;
  const targets = elements ?? (element ? [element] : roots);
  const current = targets.find(item => !item.locked);
  if (!current) return null;

  const { commands } = store.editor;
  const rangeOf = (id: string) => (editing?.elementId === id ? editing : null);
  const text = current.type === 'text' ? (current === element && snapshot ? snapshot : getTextStyle(current, rangeOf(current.id))) : null;
  // 样式命令作用于整个选区。混选含锁定元素时只按 id 更新可编辑目标。
  const hasLocked = roots.some(item => item.locked);
  const setStroke = (patch: StrokePatch) => {
    if (hasLocked) {
      for (const item of roots) {
        if (item.locked || item.type !== current.type) continue;
        const update = item.type === 'text' ? applyTextStyle(item, patch, rangeOf(item.id)) : patch;
        if (update) commands.updateElement(item.id, update);
      }
    } else if (text) {
      if (setStyle) setStyle(patch);
      else commands.setTextStyle(patch);
    } else commands.setSelectionStyle(patch);
  };
  const setShadow = (shadow: ShadowStyle | null) => {
    if (!hasLocked) return commands.setSelectionStyle({ shadow });
    for (const item of roots) {
      if (!item.locked) commands.updateElement(item.id, { shadow: shadow ?? undefined });
    }
  };

  return (
    <Popover>
      <PopoverTrigger className={cn(buttonVariants({ variant: 'ghost' }), 'gap-2')} aria-label={translate('toolbar.effects')}>
        <Sparkles size={16} />
        {translate('toolbar.effects')}
      </PopoverTrigger>
      <PopoverContent align="center" className="max-h-[calc(100vh-150px)] w-72 overflow-y-auto p-3">
        <div>
          {current.type === 'image' && (
            <ImageFilters images={targets.filter((item): item is ImageElement => item.type === 'image' && !item.locked)} store={store} />
          )}
          {current.type === 'image' && <StrokeControls style={current} setStroke={setStroke} />}
          {text && <StrokeControls style={text.style} setStroke={setStroke} />}
          <ShadowControls shadow={current.shadow} setShadow={setShadow} />
        </div>
      </PopoverContent>
    </Popover>
  );
});
