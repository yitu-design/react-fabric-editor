import { Button } from '@/components/ui/button';
import { LockKeyholeOpen, LockKeyhole } from 'lucide-react';
import { Tooltip } from 'antd';
import { StoreType } from '@/model/store';
import { useLock } from '@/hooks/use-lock';

export const LockButton = ({ store }: { store: StoreType }) => {
  const { disabled, locked } = useLock({ store });
  const Icon = locked ? LockKeyholeOpen : LockKeyhole;
  return (
    <Tooltip title="Lock" placement="bottom">
      <Button variant="ghost" size="icon-sm" disabled={disabled}>
        <Icon />
      </Button>
    </Tooltip>
  );
};
