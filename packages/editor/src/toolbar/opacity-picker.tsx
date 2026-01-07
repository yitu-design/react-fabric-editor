import { Blend } from 'lucide-react';
import { Popover, Tooltip, Button } from 'antd';
import { observer } from 'mobx-react-lite';
import { StoreType } from '@/model/store';

export const OpacityPicker = observer(({ store }: { store: StoreType }) => {
  const p = store.selectedShapes.length > 0;
  return (
    <Tooltip title="Opacity" placement="bottom">
      <Popover content={<div>Opacity Opacity</div>} trigger="click">
        <Button
          type="text"
          disabled={!p}
          styles={{
            root: {
              padding: '0 7px',
            },
          }}
        >
          <Blend size={16} />
        </Button>
      </Popover>
    </Tooltip>
  );
});
