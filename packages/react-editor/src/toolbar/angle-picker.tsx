import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { normalizeAngle } from '@ydesign/core';

import type { StoreType } from '../model/store';
import { translate } from '@/utils/l10n';
import { useSelection } from '../hooks';

/** 文档角度 0–360 → 展示用 -180–180 */
function toSignedAngle(angle: number): number {
  const value = normalizeAngle(angle);
  return Math.round(value > 180 ? value - 360 : value);
}

export const AnglePicker = observer(({ store }: { store: StoreType }) => {
  const { elements, angle } = useSelection(store);
  const targets = elements.filter(element => !element.locked);
  const hasElements = targets.length > 0;
  // 只有一个未锁定元素时，rotateSelection 直接设置该元素的角度。
  const value = toSignedAngle(targets.length === 1 ? targets[0].rotation : (angle ?? 0));
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (next: number) => {
    setDraft(null);
    if (Number.isFinite(next)) store.editor.commands.rotateSelection(normalizeAngle(Math.round(next)));
  };

  return (
    <Tooltip>
      <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
        <div className="mx-0.5 flex items-center gap-1" aria-disabled={!hasElements}>
          <Input
            className="w-[75px] text-right tabular-nums"
            type="number"
            step={1}
            disabled={!hasElements}
            value={draft ?? String(value)}
            aria-label={translate('toolbar.rotate')}
            onChange={event => {
              setDraft(event.currentTarget.value);
            }}
            onBlur={event => {
              if (draft !== null) commit(event.currentTarget.valueAsNumber);
            }}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                event.currentTarget.blur();
              } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault();
                const delta = event.key === 'ArrowUp' ? 1 : -1;
                const current = event.currentTarget.valueAsNumber;
                commit((Number.isFinite(current) ? current : value) + delta * (event.shiftKey ? 10 : 1));
              }
            }}
          />
          <span className="text-xs text-muted-foreground">°</span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom">{translate('toolbar.rotate')}</TooltipContent>
    </Tooltip>
  );
});
