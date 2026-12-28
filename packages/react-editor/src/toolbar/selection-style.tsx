import { useMemo, useState } from 'react';
import { isGradientPaint, type Paint } from '@ydesign/core/headless';
import { ColorPicker, type Color } from '@/components/ui/color-picker';
import { Input } from '@/components/ui/input';

export function PaintPicker({ value, onChange, solidOnly }: { value: Paint; onChange: (paint: Paint) => void; solidOnly?: boolean }) {
  const [draft, setDraft] = useState<Color>();
  const color = useMemo(
    () => (isGradientPaint(value) ? value.stops.map(stop => ({ color: stop.color, percent: stop.offset * 100 })) : value),
    [value]
  );

  return (
    <ColorPicker
      value={draft ?? color}
      mode={solidOnly ? 'single' : ['single', 'gradient']}
      onOpenChange={open => {
        if (!open) setDraft(undefined);
      }}
      onChange={setDraft}
      onChangeComplete={next => {
        // 颜色面板只编辑色标，不覆盖已有渐变类型与角度。
        onChange(
          next.isGradient()
            ? {
                ...(isGradientPaint(value) ? value : { type: 'linear', angle: 0 }),
                stops: next.getColors().map(stop => ({ color: stop.color.toRgbString(), offset: stop.percent / 100 })),
              }
            : next.toRgbString()
        );
        setDraft(undefined);
      }}
    />
  );
}

type NumberInputProps = {
  id?: string;
  label: string;
  className: string;
  min: number;
  max: number;
  value: number;
  mixed?: boolean;
  onChange: (value: number) => void;
};

/** 允许清空和输入中间值（例如行高 120 的首位 1），失焦后显示文档值。 */
export function StyleNumberInput({ id, label, className, min, max, value, mixed, onChange }: NumberInputProps) {
  const [draft, setDraft] = useState<string>();
  return (
    <Input
      id={id}
      type="number"
      aria-label={label}
      className={className}
      min={min}
      max={max}
      value={draft ?? (mixed ? '' : value)}
      placeholder={mixed ? '混合' : undefined}
      onBlur={() => setDraft(undefined)}
      onChange={event => {
        const next = event.currentTarget.valueAsNumber;
        setDraft(event.currentTarget.value);
        if (next >= min && next <= max) onChange(next);
      }}
    />
  );
}
