import { Popover, Button } from 'antd';
import { observer } from 'mobx-react-lite';
import { Sparkles } from 'lucide-react';
import { StoreType } from '../model/store';
import { FabricObject } from '@ydesign/core';

// 图片
// 文字
// 形状

export const FiltersPicker = observer(
  ({ element, store, elements }: { elements?: Array<FabricObject>; element?: FabricObject; store: StoreType }) => {
    console.log(element, store, elements);
    return (
      <Popover trigger="click" content={<div>效果</div>}>
        <Button
          type="text"
          icon={<Sparkles size={16} style={{ display: 'flex' }} />}
          styles={{
            root: {
              padding: '0 6px',
            },
          }}
        >
          Effects
        </Button>
      </Popover>
    );
  }
);
