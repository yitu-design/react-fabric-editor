import { Copy } from 'lucide-react';
import { Tooltip, Button } from 'antd';
import { StoreType } from '@/model/store';
import { observer } from 'mobx-react-lite';
import { useDuplicateElement } from '@/hooks/use-duplicate-element';

export const DuplicateButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, duplicate } = useDuplicateElement({ store });
  return (
    <Tooltip title="Duplicate" placement="bottom">
      <Button
        type="text"
        styles={{ root: { padding: '0 7px' } }}
        disabled={disabled}
        onClick={() => {
          duplicate();
        }}
      >
        <Copy size={16} />
      </Button>
    </Tooltip>
  );
});
