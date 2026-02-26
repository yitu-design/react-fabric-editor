import type { StoreType } from '../model/store';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { Button, Popover, Slider, Select } from 'antd';

import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';

export const DownloadButton = observer(({ store }: { store: StoreType }) => {
  const [type, setType] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [quality, setQuality] = useState(1);
  const [multiplier, setMultiplier] = useState(1);

  return (
    <Popover
      content={
        <div className="w-80">
          <div className="mb-4">
            <div style={{ marginBottom: '8px' }} className="text-gray-500">
              {translate('toolbar.fileType')}
            </div>
            <Select value={type} onChange={setType} style={{ width: '100%' }}>
              <Select.Option value="png">PNG</Select.Option>
              <Select.Option value="jpeg">JPEG</Select.Option>
            </Select>
          </div>
          <div className="mb-4">
            <div style={{ marginBottom: '8px' }} className="text-gray-500">
              {translate('toolbar.quality')}
            </div>
            <div style={{ padding: '0 15px' }}>
              <Slider
                min={0.2}
                max={1}
                value={quality}
                step={0.2}
                onChange={setQuality}
                marks={{
                  0.2: '20%',
                  0.4: '40%',
                  0.6: '60%',
                  0.8: '80%',
                  1: '100%',
                }}
              />
            </div>
          </div>
          <div className="mb-4">
            <div style={{ marginBottom: '8px' }} className="text-gray-500">
              {translate('toolbar.multiplier')}
            </div>
            <div style={{ padding: '0 15px' }}>
              <Slider
                min={0.5}
                max={3}
                value={multiplier}
                step={0.5}
                onChange={setMultiplier}
                marks={{ 0.5: 0.5, 1: 1, 1.5: 1.5, 2: 2, 2.5: 2.5, 3: 3 }}
              />
            </div>
            <div className="text-sm text-gray-500 py-1">
              {translate('toolbar.size')}：{Math.round(store.width * multiplier)} x{' '}
              {Math.round(store.height * multiplier)} px
            </div>
          </div>
          <div>
            <Button
              type="primary"
              block
              onClick={async () => {
                // 导出json
                const json = store.toJSON();
                console.log('导出json', json);
                // 导出的base64
                // const base64 = await store.toDataURL();
                // console.log('导出base64', base64);
                // 导出 toObject
                // const obj = store.toObject();
                // console.log('导出toObject', obj);
                // 导出toBlob
                // const blob = await store.toBlob();
                // console.log('导出 toBlob', blob);
                // downloadFile(blob!, `${store.name}.png`);
                store.saveAsImage({ format: type, quality, multiplier: multiplier });
              }}
              icon={<Download size={16} />}
            >
              {translate('toolbar.download')} {type.toUpperCase()}
            </Button>
          </div>
        </div>
      }
      trigger="click"
    >
      <Button type="primary" icon={<Download size={16} />} style={{ width: 155 }}>
        {translate('toolbar.download')}
      </Button>
    </Popover>
  );
});

export default DownloadButton;
