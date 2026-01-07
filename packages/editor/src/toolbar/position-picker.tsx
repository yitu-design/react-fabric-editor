// import { Button } from '@/components/ui/button';
import { Layers } from 'lucide-react';
import { Popover, Button, Typography, Divider } from 'antd';
import { observer } from 'mobx-react-lite';
import { StoreType } from '@/model/store';
import { ChevronUp, ChevronsUp, ChevronDown, ChevronsDown } from 'lucide-react';

const { Text } = Typography;

export const PositionPicker = observer(({ store }: { store: StoreType }) => {
  const hasSelection = store.selectedElements.length > 0;
  const selectedIds = store.selectedElementsIds;
  const allLocked = store.selectedElements.every(e => e.locked);
  const isMultiLocked = allLocked && store.selectedElements.length > 1;

  return (
    <Popover
      content={
        <div style={{ width: 280 }}>
          <Divider size="small">layering</Divider>
          <div style={{ display: 'flex' }}>
            <div style={{ width: '50%' }}>
              <Button type="text" block icon={<ChevronUp size={16} />}>
                Forward
              </Button>
              <Button type="text" block icon={<ChevronsUp size={16} />}>
                To Front
              </Button>
            </div>
            <div style={{ width: '50%' }}>
              <Button type="text" block icon={<ChevronDown size={16} />}>
                Backward
              </Button>
              <Button type="text" block icon={<ChevronsDown size={16} />}>
                To back
              </Button>
            </div>
          </div>
          {!allLocked && (
            <>
              <Divider size="small">Position</Divider>
              <div style={{ display: 'flex' }}>
                <div style={{ width: '50%' }}></div>
                <div style={{ width: '50%' }}></div>
              </div>
            </>
          )}
        </div>
      }
      trigger="click"
      placement="bottom"
    >
      <Button type="text" disabled={!hasSelection}>
        <Layers size={16} /> Position
      </Button>
    </Popover>
  );
});
