import { Blend } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import type { StoreType } from '../model/store';
import { useSelection } from '../hooks';

import { translate } from '@/utils/l10n';

export const OpacityPicker = observer(({ store }: { store: StoreType }) => {
  // setSelectionOpacity 调整组本身，不能从第一个子元素回读。
  const { elements } = useSelection(store);
  const opacity = Math.round(100 * (elements[0]?.opacity ?? 1));
  const disabled = !elements.length || elements.some(element => element.locked);

  const onChange = (newValue: number) => {
    if (!disabled && Number.isFinite(newValue)) store.editor.commands.setSelectionOpacity(newValue / 100);
  };

  return (
    <Popover>
      <PopoverTrigger
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
        disabled={disabled}
        aria-label={translate('toolbar.transparency')}
      >
        <Blend size={16} />
      </PopoverTrigger>
      <PopoverContent align="center" className="w-64">
        <PopoverHeader>
          <PopoverTitle>{translate('toolbar.transparency')}</PopoverTitle>
        </PopoverHeader>
        <div className="flex items-center gap-3">
          <Slider
            className="flex-1"
            min={0}
            max={100}
            step={1}
            value={opacity}
            aria-label={translate('toolbar.transparency')}
            onValueChange={value => {
              onChange(Array.isArray(value) ? value[0] : value);
            }}
          />
          <div className="flex items-center gap-1">
            <Input
              className="w-18 text-right tabular-nums"
              type="number"
              min={0}
              max={100}
              step={1}
              value={opacity}
              aria-label={`${translate('toolbar.transparency')} (%)`}
              onChange={event => {
                onChange(event.currentTarget.valueAsNumber);
              }}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
});
