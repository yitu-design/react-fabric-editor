import type { StoreType } from '../model/store';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';

/** 一键下载当前画布为 PNG（无格式/质量/倍率选项，业务方可自行实现高级下载 UI） */
export const DownloadButton = observer(({ store }: { store: StoreType }) => {
  return (
    <Button
      variant="default"
      size="sm"
      className="flex items-center gap-2 w-32"
      onClick={() => {
        store.saveAsImage({ format: 'png', quality: 1, multiplier: 1 });
      }}
    >
      <Download size={16} />
      {translate('toolbar.download')}
    </Button>
  );
});

export default DownloadButton;
