import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Button, Switch, Tooltip } from 'antd';
import { Info } from 'lucide-react';

import type { StoreType } from '../model/store';
import { pxToUnit } from '@/utils/unit';

const SIZE_CATEGORIES = [];

export const SizePanel = observer(({ store }: { store: StoreType }) => {
  console.log('SizePanel', store);
  const [isMagic, setIsMagic] = useState(true);
  const [computedWidth, setComputedWidth] = useState(store.width);
  const [computedHeight, setComputedHeight] = useState(store.height);
  const unit = pxToUnit({ px: 10, unit: store.unit as any, dpi: store.dpi });
  console.log('unit ---', unit);

  return (
    <div style={{ height: '100%', overflow: 'auto', paddingRight: '3px' }}>
      <div style={{ paddingBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span>Use magic resize</span>
          <Tooltip title="Use magic resize" placement="bottom">
            <Button
              type="text"
              styles={{
                root: {
                  padding: '0 7px',
                },
              }}
            >
              <Info size={16} />
            </Button>
          </Tooltip>
        </div>
        <Switch checked />
      </div>
    </div>
  );
});
