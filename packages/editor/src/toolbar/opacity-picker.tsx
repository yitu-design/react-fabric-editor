import { Blend } from 'lucide-react';
import { Popover, Tooltip, Button, InputNumber, Slider } from 'antd';
import { observer } from 'mobx-react-lite';
import { StoreType } from '@/model/store';
import { useState } from 'react';
import type { InputNumberProps } from 'antd';

export const OpacityPicker = observer(({ store }: { store: StoreType }) => {
  const hasElements = store.selectedShapes.length > 0;
  const [inputValue, setInputValue] = useState(0);
  const [state, setState] = useState({ opacity: 1 });

  const onChange: InputNumberProps['onChange'] = newValue => {
    setInputValue(newValue as number);
  };

  return (
    <Tooltip title="Opacity" placement="bottom">
      <Popover
        content={
          <div>
            <div style={{ textAlign: 'center', marginBottom: 10 }}>Transparency</div>
            <div style={{ display: 'flex' }}>
              <div style={{ width: 170, paddingRight: 20 }}>
                <Slider min={0} max={100} onChange={onChange} value={typeof inputValue === 'number' ? inputValue : 0} />
              </div>
              <InputNumber
                min={0}
                max={100}
                value={inputValue}
                onChange={onChange}
                size="small"
                styles={{
                  root: {
                    width: 65,
                  },
                }}
              />
            </div>
          </div>
        }
        trigger="click"
      >
        <Button
          type="text"
          disabled={!hasElements}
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
