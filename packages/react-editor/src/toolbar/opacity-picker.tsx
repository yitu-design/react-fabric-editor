import { Blend } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';

import type { StoreType } from '@/model/store';

import { translate } from '@/utils/l10n';
import { canvasView, useCanvasShapes } from '@/canvas-view';

export const OpacityPicker = observer(({ store }: { store: StoreType }) => {
  const shapes = useCanvasShapes();
  const element = shapes[0];
  const hasElements = shapes.length > 0;

  const [opacity, setOpacity] = useState(() => {
    return Math.round(100 * (element?.opacity ?? 1));
  });

  // 监听外部元素变化，同步到本地状态
  useEffect(() => {
    if (element) {
      setOpacity(Math.round(100 * element.opacity));
    }
  }, [element]);

  const onChange = (newValue: number | null) => {
    if (newValue == null || Number.isNaN(newValue)) return;
    const val = Math.max(0, Math.min(newValue, 100));
    setOpacity(val);
    store.set({
      opacity: val / 100,
    });
    canvasView.refresh('opacity');
  };

  return (
    <Popover>
      <PopoverTrigger
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
        disabled={!hasElements}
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
