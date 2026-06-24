import { LockKeyholeOpen, LockKeyhole } from 'lucide-react';
import { Tooltip, Button } from '@ydesign/ui-react';
import { StoreType } from '@/model/store';
import { useLock } from '@/hooks/use-lock';
import { observer } from 'mobx-react-lite';

import { translate } from '@/utils/l10n';

export const LockButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, locked, lock, unlock } = useLock({ store });
  const Icon = locked ? LockKeyhole : LockKeyholeOpen;
  const text = translate(locked ? 'toolbar.lockedDescription' : 'toolbar.unlockedDescription');

  return (
    <Tooltip title={text} placement="bottom">
      <Button
        variant="ghost"
        tone="neutral"
        size="md"
        iconOnly
        disabled={disabled}
        onClick={() => {
          if (!locked) {
            lock();
          } else {
            unlock();
          }
        }}
      >
        <Icon size={16} />
      </Button>
    </Tooltip>
  );
});
