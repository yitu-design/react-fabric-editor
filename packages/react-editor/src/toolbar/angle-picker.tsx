// import { RotateCw } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';

import type { StoreType } from '@/model/store';
import { translate } from '@/utils/l10n';

/** Fabric 0–360 → 展示用 -180–180 */
function toSignedAngle(angle: number): number {
  let a = ((angle % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return Math.round(a);
}

export const AnglePicker = observer(({ store }: { store: StoreType }) => {
  const hasElements = store.selectedElements.length > 0;
  // selectedElements 依赖 _updateTrigger，旋转结束 / 撤销后会刷新
  const active = store.editor?.customCanvas?.canvas?.getActiveObject();
  const sourceAngle = hasElements ? (active?.angle ?? store.selectedElements[0]?.angle ?? 0) : 0;

  const [angle, setAngle] = useState(() => toSignedAngle(sourceAngle));
  const [draft, setDraft] = useState(() => String(toSignedAngle(sourceAngle)));

  useEffect(() => {
    const next = toSignedAngle(sourceAngle);
    setAngle(next);
    setDraft(String(next));
  }, [sourceAngle, hasElements]);

  const commit = (raw: string) => {
    const parsed = Number.parseFloat(raw);
    if (Number.isNaN(parsed)) {
      setDraft(String(angle));
      return;
    }
    const signed = Math.round(parsed);
    const normalized = ((signed % 360) + 360) % 360;
    setAngle(toSignedAngle(normalized));
    setDraft(String(toSignedAngle(normalized)));
    store.editor?.objectsHandler.setAngle(normalized);
    store._triggerUpdate();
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
            value={draft}
            aria-label={translate('toolbar.rotate')}
            onChange={event => {
              setDraft(event.currentTarget.value);
            }}
            onBlur={event => {
              commit(event.currentTarget.value);
            }}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                event.currentTarget.blur();
              } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault();
                const delta = event.key === 'ArrowUp' ? 1 : -1;
                const step = event.shiftKey ? 10 : delta;
                const next = angle + step;
                const normalized = ((next % 360) + 360) % 360;
                const signed = toSignedAngle(normalized);
                setAngle(signed);
                setDraft(String(signed));
                store.editor?.objectsHandler.setAngle(normalized);
                store._triggerUpdate();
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
