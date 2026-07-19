import type { StoreType } from '@ydesign/react-editor/model/store';
import { Download, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@ydesign/react-editor/components/ui/popover';
import { Slider } from '@ydesign/react-editor/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ydesign/react-editor/components/ui/select';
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
    <Popover>
      <PopoverTrigger render={<Button className="w-[155px]" />}>
        <Download size={16} />
        {translate('toolbar.download')}
        <ChevronDown size={14} />
      </PopoverTrigger>
      <PopoverContent align="end" side="bottom" className="w-80">
        <div>
          <div className="mb-4">
            <div style={{ marginBottom: '8px' }} className="text-gray-500">
              {translate('toolbar.fileType')}
            </div>
            <Select value={type} onValueChange={value => setType(value as DownloadFormat)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="png">PNG</SelectItem>
                <SelectItem value="jpeg">JPEG</SelectItem>
                <SelectItem value="json">JSON</SelectItem>
              </SelectContent>
            </Select>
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
                    onValueChange={value => setQuality(Array.isArray(value) ? value[0] : value)}
                  />
                  <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                    <span>20%</span>
                    <span>100%</span>
                  </div>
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
                    onValueChange={value => setMultiplier(Array.isArray(value) ? value[0] : value)}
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
              className="w-full"
              onClick={() => {
                if (type === 'json') {
                  store.saveAsJSON(`${store.name || 'design'}.json`);
                  return;
                }
                store.saveAsImage({ format: type, quality, multiplier });
              }}
            >
              <Download size={16} />
              {translate('toolbar.download')} {type.toUpperCase()}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
});
