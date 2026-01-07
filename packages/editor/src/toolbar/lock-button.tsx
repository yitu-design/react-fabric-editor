import { Button } from '@/components/ui/button';
import { LockKeyholeOpen, LockKeyhole } from 'lucide-react';
import { Tooltip } from 'antd';
import { StoreType } from '@/model/store';
import { useLock } from '@/hooks/use-lock';
import { observer } from 'mobx-react-lite';

export const LockButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, locked, lock, unlock } = useLock({ store });
  const Icon = locked ? LockKeyhole : LockKeyholeOpen;

  return (
    <Tooltip title="Lock" placement="bottom">
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        onClick={() => {
          if (!locked) {
            lock();
          } else {
            unlock();
          }
        }}
      >
        <Icon />
      </Button>
    </Tooltip>
  );
});
