import { useMemo, useState } from 'react';
import { isGradientPaint, type DesignElement, type Paint } from '@ydesign/core/headless';
import { ColorPicker, type Color } from '@/components/ui/color-picker';
import { Input } from '@/components/ui/input';
import type { StoreType } from '../model/store';

/** v2 样式命令只处理顶层元素；组内叶子需通过所属顶层组提交，不能直接按叶子 id 更新。 */
export function updateSelectedGroups(
  store: StoreType,
  elements: DesignElement[],
  updateLeaf: (element: DesignElement) => DesignElement
) {
  const visit = (element: DesignElement): DesignElement => {
    if (element.type !== 'group') return updateLeaf(element);
    const children = element.children.map(visit);
    return children.some((child, index) => child !== element.children[index]) ? { ...element, children } : element;
  };

  for (const element of elements) {
    if (element.type !== 'group') continue;
    const next = visit(element);
    if (next !== element && next.type === 'group') store.editor.commands.updateElement(element.id, { children: next.children });
  }
}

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
