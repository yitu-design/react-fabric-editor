import { Button } from '@/components/ui/button';
import { LockKeyholeOpen, LockKeyhole } from 'lucide-react';
import { Tooltip } from 'antd';
import { StoreType } from '@/model/store';
import { useLock } from '@/hooks/use-lock';
import { observer } from 'mobx-react-lite';
// import { useState, useEffect } from 'react';

export const LockButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, locked, lock, unlock } = useLock({ store });
  // const [state, setState] = useState<{ locked: boolean }>({ locked: false });
  const Icon = locked ? LockKeyhole : LockKeyholeOpen;

  // useEffect(() => {
  //   setState({ locked: !!locked });
  // }, [locked]);

  return (
    <Tooltip title="Lock" placement="bottom">
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        onClick={() => {
          if (!locked) {
            lock();
            // setState({ locked: true });
          } else {
            unlock();
            // setState({ locked: false });
          }
        }}
      >
        <Icon />
      </Button>
    </Tooltip>
  );
});
