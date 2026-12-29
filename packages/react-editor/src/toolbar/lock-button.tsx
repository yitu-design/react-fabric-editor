import { LockKeyholeOpen, LockKeyhole } from 'lucide-react';
import { observer } from 'mobx-react-lite';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';

import type { StoreType } from '../model/store';
import { useLock } from '../hooks/use-lock';

import { translate } from '@/utils/l10n';

export const LockButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, locked, lock, unlock } = useLock({ store });
  const Icon = locked ? LockKeyhole : LockKeyholeOpen;
  const text = translate(locked ? 'toolbar.lockedDescription' : 'toolbar.unlockedDescription');

  return (
    <Tooltip>
      <TooltipTrigger delay={0} render={<span className="inline-flex" />}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={text}
          disabled={disabled}
          onClick={locked ? unlock : lock}
        >
          <Icon size={16} />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{text}</TooltipContent>
    </Tooltip>
  );
});
