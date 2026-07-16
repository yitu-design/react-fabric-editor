import type { StoreType } from '@ydesign/react-editor/model/store';
import { Download, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button, Popover, Slider, Select } from '@ydesign/ui-react';
import { observer } from 'mobx-react-lite';
import { translate } from '@ydesign/react-editor/utils/l10n';

type DownloadFormat = 'png' | 'jpeg' | 'json';

/**
 * Demo Topbar 下载：
 * - PNG / JPEG → saveAsImage（当前页）
 * - JSON → saveAsJSON（多页 DesignDocument，便于排查 pages 结构）
 */
export const DownloadButton = observer(({ store }: { store: StoreType }) => {
  const [type, setType] = useState<DownloadFormat>('png');
  const [quality, setQuality] = useState(1);
  const [multiplier, setMultiplier] = useState(1);

  const isImage = type === 'png' || type === 'jpeg';

  return (
    <Popover
      placement="bottom-end"
      content={
        <div className="w-80">
          <div className="mb-4">
            <div style={{ marginBottom: '8px' }} className="text-gray-500">
              {translate('toolbar.fileType')}
            </div>
            <Select
              value={type}
              onChange={value => setType(value as DownloadFormat)}
              options={[
                { value: 'png', label: 'PNG' },
                { value: 'jpeg', label: 'JPEG' },
                { value: 'json', label: 'JSON' },
              ]}
            />
          </div>

          {isImage ? (
            <>
              <div className="mb-4">
                <div style={{ marginBottom: '8px' }} className="text-gray-500">
                  {translate('toolbar.quality')} ({Math.round(quality * 100)}%)
                </div>
                <div style={{ padding: '0 10px' }}>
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
                <div style={{ padding: '0 10px' }}>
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
                  {translate('toolbar.size')}：{Math.round(store.width * multiplier)} x {Math.round(store.height * multiplier)} px
                </div>
              </div>
            </>
          ) : (
            <div className="mb-4 text-sm text-gray-500" style={{ lineHeight: 1.5 }}>
              {translate('toolbar.downloadJsonHint')}
            </div>
          )}

          <div>
            <Button
              variant="solid"
              tone="primary"
              block
              iconLeft={<Download size={16} />}
              onClick={() => {
                if (type === 'json') {
                  store.saveAsJSON(`${store.name || 'design'}.json`);
                  return;
                }
                store.saveAsImage({ format: type, quality, multiplier });
              }}
            >
              {translate('toolbar.download')} {type.toUpperCase()}
            </Button>
          </div>
        </div>
      }
      trigger="click"
    >
      <Button variant="solid" tone="primary" iconLeft={<Download size={16} />} iconRight={<ChevronDown size={14} />} style={{ width: 155 }}>
        {translate('toolbar.download')}
      </Button>
    </Popover>
  );
});
