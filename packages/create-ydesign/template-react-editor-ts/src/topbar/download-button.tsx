import { useActivePage } from '@ydesign/react-editor/hooks';
import type { StoreType } from '@ydesign/react-editor/model/store';
import { Download, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@ydesign/react-editor/components/ui/popover';
import { Slider } from '@ydesign/react-editor/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ydesign/react-editor/components/ui/select';
import { translate } from '@ydesign/react-editor/utils/l10n';

/** 业务层下载按钮：支持选择格式、质量、导出倍率 */
export const DownloadButton = ({ store }: { store: StoreType }) => {
  const { width, height } = useActivePage(store);
  const [type, setType] = useState<'png' | 'jpeg'>('png');
  const [quality, setQuality] = useState(1);
  const [multiplier, setMultiplier] = useState(1);
  const [exporting, setExporting] = useState(false);

  const handleDownload = async () => {
    setExporting(true);
    try {
      const dataUrl = await store.toDataURL({
        mimeType: type === 'jpeg' ? 'image/jpeg' : 'image/png',
        quality,
        pixelRatio: multiplier,
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `design.${type === 'jpeg' ? 'jpg' : 'png'}`;
      link.click();
    } finally {
      setExporting(false);
    }
  };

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
            <Select value={type} onValueChange={value => setType(value === 'jpeg' ? 'jpeg' : 'png')}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="png">PNG</SelectItem>
                <SelectItem value="jpeg">JPEG</SelectItem>
              </SelectContent>
            </Select>
          </div>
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
              {translate('toolbar.size')}：{Math.round(width * multiplier)} x {Math.round(height * multiplier)} px
            </div>
          </div>
          <div>
            <Button className="w-full" disabled={exporting} onClick={() => void handleDownload()}>
              <Download size={16} />
              {translate('toolbar.download')} {type.toUpperCase()}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
