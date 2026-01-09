import { Blend } from 'lucide-react';
import { Popover, Tooltip, Button, InputNumber, Slider } from 'antd';
import { observer } from 'mobx-react-lite';
import { StoreType } from '@/model/store';
// import { useState } from 'react';
import type { InputNumberProps } from 'antd';

export const OpacityPicker = observer(({ store }: { store: StoreType }) => {
  const hasElements = store.selectedShapes.length > 0;
  const s = store.selectedShapes[0];
  const value = Math.round(100 * (null === s || void 0 === s ? void 0 : s.opacity));
  console.log('value', value);

  const onChange: InputNumberProps['onChange'] = newValue => {
    const val = Math.max(0, Math.min(newValue as number, 100));
    // console.log(e);
    // setInputValue(newValue as number);
    store.editor?.objectsHandler.update({
      opacity: val / 100,
    });
  };

  return (
    <Tooltip title="Opacity" placement="bottom">
      <Popover
        content={
          <div>
            <div style={{ textAlign: 'center', marginBottom: 10 }}>Transparency</div>
            <div style={{ display: 'flex' }}>
              <div style={{ width: 170, paddingRight: 20 }}>
                <Slider min={0} max={100} onChange={onChange} value={value} />
              </div>
              <InputNumber
                min={0}
                max={100}
                value={value}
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
