import { Button } from '@/components/ui/button';
import { Copy } from 'lucide-react';
import { Tooltip } from 'antd';
import { StoreType } from '@/model/store';
import { observer } from 'mobx-react-lite';
import { useDuplicateElement } from '@/hooks/use-duplicate-element';

export const DuplicateButton = observer(({ store }: { store: StoreType }) => {
  const { disabled, duplicate } = useDuplicateElement({ store });
  return (
    <Tooltip title="Duplicate" placement="bottom">
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        onClick={() => {
          duplicate();
        }}
      >
        <Copy />
      </Button>
    </Tooltip>
  );
});
