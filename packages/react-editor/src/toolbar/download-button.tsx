import type { StoreType } from '../model/store';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { observer } from 'mobx-react-lite';
import { translate } from '@/utils/l10n';
import { toast } from '@/components/ui/sonner';

/**
 * 一键下载当前画布为 PNG。
 *
 * 导出前自动检测客户端能力：超出 8000 px 阈值时弹出 warning toast，
 * 提示用户考虑服务端渲染，但默认仍继续导出（onExceedThreshold: 'warn'）。
 * 业务方若需要拦截并引导云渲染，可改为 onExceedThreshold: 'block' 并自定义 UI。
 */
export const DownloadButton = observer(({ store }: { store: StoreType }) => {
  const handleDownload = async () => {
    const editor = store.editor;
    if (!editor) return;

    const multiplier = 1;
    const check = editor.rendererHandler.checkExportFeasibility(multiplier);

    if (!check.feasible) {
      toast.warning('画布尺寸较大，导出可能失败', {
        description: `导出像素为 ${check.exportWidth} × ${check.exportHeight} px，超出浏览器限制。建议导出 SVG 或使用服务端渲染。`,
        duration: 6000,
      });
    }

    store.saveAsImage({ format: 'png', quality: 1, multiplier });
  };

  return (
    <Button
      variant="default"
      size="sm"
      className="flex items-center gap-2 w-32"
      onClick={handleDownload}
    >
      <Download size={16} />
      {translate('toolbar.download')}
    </Button>
  );
});

export default DownloadButton;
