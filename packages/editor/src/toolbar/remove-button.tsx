import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { Tooltip } from 'antd';
import { StoreType } from '../model/store';

export const RemoveButton = ({ store }: { store: StoreType }) => {
  console.log('store', store);
  return (
    <Tooltip title="Remove" placement="bottom">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => {
          console.log(store.editor?.objectsHandlers.clear());
        }}
      >
        <Trash2 />
      </Button>
    </Tooltip>
  );
};
