import { Blend } from 'lucide-react';
import { Popover, Tooltip, Button, InputNumber, Slider } from 'antd';
import { observer } from 'mobx-react-lite';
import { useState, useEffect } from 'react';

import type { StoreType } from '@/model/store';
import type { InputNumberProps } from 'antd';

import { translate } from '@/utils/l10n';

export const OpacityPicker = observer(({ store }: { store: StoreType }) => {
  const hasElements = store.selectedShapes.length > 0;
  const element = store.selectedShapes[0];

  const [opacity, setOpacity] = useState(() => {
    return Math.round(100 * (element?.opacity ?? 1));
  });

  // 监听外部元素变化，同步到本地状态
  useEffect(() => {
    if (element) {
      setOpacity(Math.round(100 * (element.opacity ?? 1)));
    }
  }, [element, element?.opacity]);

  const onChange: InputNumberProps['onChange'] = newValue => {
    const val = Math.max(0, Math.min(newValue as number, 100));
    setOpacity(val);
    store.editor?.objectsHandler.update({
      opacity: val / 100,
    });
  };

  return (
    <Tooltip title={translate('toolbar.transparency')} placement="bottom">
      <Popover
        content={
          <div>
            <div style={{ textAlign: 'center', marginBottom: 10 }}>{translate('toolbar.transparency')}</div>
            <div style={{ display: 'flex' }}>
              <div style={{ width: 170, paddingRight: 20 }}>
                <Slider min={0} max={100} onChange={onChange} value={opacity} />
              </div>
              <InputNumber
                min={0}
                max={100}
                value={opacity}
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
