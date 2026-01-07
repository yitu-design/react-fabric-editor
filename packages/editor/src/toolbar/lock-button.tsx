import { LockKeyholeOpen, LockKeyhole } from 'lucide-react';
import { Tooltip, Button } from 'antd';
import { StoreType } from '@/model/store';
import { useLock } from '@/hooks/use-lock';
import { observer } from 'mobx-react-lite';

export const LockButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, locked, lock, unlock } = useLock({ store });
  const Icon = locked ? LockKeyhole : LockKeyholeOpen;

  return (
    <Tooltip title="Lock" placement="bottom">
      <Button
        type="text"
        styles={{ root: { padding: '0 7px' } }}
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
