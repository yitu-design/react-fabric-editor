import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { Tooltip } from 'antd';
import { StoreType } from '../model/store';
import { useRemoveElement } from '@/hooks/use-remove-element';
import { observer } from 'mobx-react-lite';

export const RemoveButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, remove } = useRemoveElement({ store });
  return (
    <Tooltip title="Remove" placement="bottom">
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        onClick={() => {
          remove();
        }}
      >
        <Trash2 />
      </Button>
    </Tooltip>
  );
});
