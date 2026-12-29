import type { StoreType } from '../model/store';
import type { ExportInspection } from '@ydesign/core';
import { observer } from 'mobx-react-lite';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { translate } from '@/utils/l10n';
import { toast } from '@/components/ui/sonner';

/**
 * 一键下载当前画布为 PNG。
 * 导出前通过 core 的 inspectExport 检测导出可行性，超出预算时提示用户但仍继续导出。
 */
export const DownloadButton = observer(({ store }: { store: StoreType }) => {
  const handleDownload = async () => {
    const check = store.editor.commands.inspectExport({ format: 'png', multiplier: 1 }) as ExportInspection;
    if (!check.feasible) {
      toast.warning('画布尺寸较大，导出可能失败', {
        description: `导出像素为 ${check.width} × ${check.height} px，超出浏览器限制。建议导出 SVG 或使用服务端渲染。`,
        duration: 6000,
      });
    }

    try {
      const href = await store.toDataURL({ mimeType: 'image/png', pixelRatio: 1, quality: 1 });
      const link = document.createElement('a');
      link.href = href;
      link.download = 'yitu.png';
      link.click();
    } catch {
      toast.error('图片导出失败');
    }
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
