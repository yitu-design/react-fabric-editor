import type { StoreType } from '@ydesign/react-editor/model/store';
import { useActivePage } from '@ydesign/react-editor/hooks';
import { inspectPageExport } from '@ydesign/core';
import { Download, ChevronDown, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@ydesign/react-editor/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@ydesign/react-editor/components/ui/popover';
import { DiscreteSlider } from '@ydesign/react-editor/components/ui/discrete-slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@ydesign/react-editor/components/ui/select';
import { toast } from '@ydesign/react-editor/components/ui/sonner';
import { translate } from '@ydesign/react-editor/utils/l10n';
import { DownloadPageSelector, useDownloadPageSelection } from './download-page-selector';

type DownloadFormat = 'png' | 'jpeg' | 'json';

const QUALITY_VALUES = [0.2, 0.4, 0.6, 0.8, 1] as const;
const MULTIPLIER_VALUES = [0.5, 1, 1.5, 2, 2.5, 3] as const;

function download(blob: Blob, filename: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export async function exportPages(
  store: StoreType,
  pageIds: string[],
  options: { format: 'png' | 'jpeg'; quality: number; multiplier: number },
  name: string
) {
  const pages = store.pages.filter(page => pageIds.includes(page.id));
  if (!pages.length) throw new Error(translate('toolbar.selectPagesRequired'));
  const render = (pageId: string): Promise<Blob> => store.editor.commands.exportImage({ ...options, pageId });
  if (pages.length === 1) return { blob: await render(pages[0].id), filename: `${name}.${options.format}` };

  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  for (const [index, page] of pages.entries()) {
    zip.file(`${index + 1}.${options.format}`, await render(page.id));
  }
  return { blob: await zip.generateAsync({ type: 'blob' }), filename: `${name}.zip` };
}

export function DownloadButton({ store, name }: { store: StoreType; name: string }) {
  const [type, setType] = useState<DownloadFormat>('png');
  const [quality, setQuality] = useState(1);
  const [multiplier, setMultiplier] = useState(1);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { pages, selectedPageIds, setSelectedPageIds } = useDownloadPageSelection(store);
  const activePage = useActivePage(store);

  const isImage = type === 'png' || type === 'jpeg';
  const isMultiPage = pages.length > 1;
  const canDownloadImage = !isMultiPage || selectedPageIds.length > 0;

  const targets = isMultiPage ? pages.filter(page => selectedPageIds.includes(page.id)) : [activePage];
  const oversized = isImage && targets.find(page => !inspectPageExport(page, { multiplier, format: type }).feasible);
  const overExportThreshold = Boolean(oversized);
  const preview = oversized || (targets.length === 1 ? targets[0] : activePage);
  const exportWidth = Math.round(preview.width * multiplier);
  const exportHeight = Math.round(preview.height * multiplier);

  const handlePopoverOpenChange = (open: boolean) => {
    setPopoverOpen(open);
    if (open) {
      setSelectedPageIds(pages.map(page => page.id));
    }
  };

  const handleDownload = async () => {
    const filename = name.trim() || 'design';
    if (type === 'json') {
      download(new Blob([JSON.stringify(store.toJSON(), null, 2)], { type: 'application/json' }), `${filename}.json`);
      return;
    }

    if (overExportThreshold) {
      toast.warning('画布尺寸较大，导出可能失败', {
        description: `导出像素为 ${exportWidth} × ${exportHeight} px，超出浏览器限制。建议导出 SVG 或使用服务端渲染。`,
        duration: 6000,
      });
    }

    setExporting(true);
    try {
      const file = await exportPages(store, targets.map(page => page.id), { format: type, quality, multiplier }, filename);
      download(file.blob, file.filename);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '导出失败');
    } finally {
      setExporting(false);
    }
  };

  const downloadLabel =
    isImage && isMultiPage && selectedPageIds.length > 1
      ? `${translate('toolbar.download')} ZIP`
      : `${translate('toolbar.download')} ${type.toUpperCase()}`;

  return (
    <Popover open={popoverOpen} onOpenChange={handlePopoverOpenChange}>
      <PopoverTrigger render={<Button className="w-[155px]" />}>
        <Download size={16} />
        {translate('toolbar.download')}
        <ChevronDown size={14} />
      </PopoverTrigger>
      <PopoverContent align="end" side="bottom" className="w-[22rem]">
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

          {isImage && isMultiPage ? (
            <DownloadPageSelector
              store={store}
              selectedIds={selectedPageIds}
              onChange={setSelectedPageIds}
            />
          ) : null}

          {isImage ? (
            <>
              <div className="mb-4">
                <div className="mb-2 text-muted-foreground">
                  {translate('toolbar.quality')} ({Math.round(quality * 100)}%)
                </div>
                <DiscreteSlider
                  value={quality}
                  values={QUALITY_VALUES}
                  formatLabel={(item: number) => `${Math.round(item * 100)}%`}
                  onValueChange={setQuality}
                />
              </div>
              <div className="mb-4">
                <div className="mb-2 text-muted-foreground">{translate('toolbar.multiplier')}</div>
                <DiscreteSlider
                  value={multiplier}
                  values={MULTIPLIER_VALUES}
                  formatLabel={(item: number) => `${item}x`}
                  onValueChange={setMultiplier}
                />
                <div className="py-1 text-sm text-muted-foreground">
                  {translate('toolbar.size')}：{exportWidth} x {exportHeight} px
                </div>
                {overExportThreshold ? (
                  <div className="mt-2 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-400">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>
                      导出尺寸超过客户端建议上限，PNG/JPEG 可能失败。可降低倍率，或改用服务端渲染。
                    </span>
                  </div>
                ) : null}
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
              disabled={exporting || (isImage && !canDownloadImage)}
              onClick={handleDownload}
            >
              <Download size={16} />
              {downloadLabel}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
