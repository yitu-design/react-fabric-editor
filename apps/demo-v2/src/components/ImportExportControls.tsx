import React, { useRef, useState } from 'react';
import {
  SCHEMA_VERSION,
  type ExportImageOptions,
  type ExportInspection,
  type PhysicalUnit,
} from '@ydesign/core/headless';
import { useCommand, usePages } from '@ydesign/react-editor/hooks';
import { Popover } from './Popover';

type DownloadFormat = 'json' | 'png' | 'jpeg' | 'svg';
type SizeMode = 'multiplier' | 'physical';

const MULTIPLIERS = [1, 1.5, 2, 3, 5, 10, 20] as const;
const DPI_PRESETS = [72, 150, 300] as const;

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function formatMemory(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`;
}

/** 顶部栏导入 JSON 与下载（JSON Schema / PNG / JPEG / SVG） */
export function ImportExportControls() {
  const { pages, activePageId } = usePages();
  const page = pages.find(p => p.id === activePageId) ?? pages[0];
  const exportJSON = useCommand<[{ pretty?: boolean }?], string>('exportJSON');
  const importJSON = useCommand<[string], { pageCount: number; elementCount: number }>('importJSON');
  const exportImage = useCommand<[ExportImageOptions?], Promise<Blob>>('exportImage');
  const exportSVG = useCommand<[], Promise<string>>('exportSVG');
  const inspectExport = useCommand<[ExportImageOptions?], ExportInspection>('inspectExport');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [format, setFormat] = useState<DownloadFormat>('json');
  const [sizeMode, setSizeMode] = useState<SizeMode>('multiplier');
  const [multiplier, setMultiplier] = useState<number>(1);
  const [unit, setUnit] = useState<PhysicalUnit>('cm');
  const [physWidth, setPhysWidth] = useState<number>(30);
  const [physHeight, setPhysHeight] = useState<number>(20);
  const [dpi, setDpi] = useState<number>(150);
  const [quality, setQuality] = useState<number>(0.92);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const isRaster = format === 'png' || format === 'jpeg';
  const rasterOptions: ExportImageOptions =
    sizeMode === 'physical'
      ? { format: format === 'jpeg' ? 'jpeg' : 'png', quality, size: { width: physWidth, height: physHeight, unit, dpi } }
      : { format: format === 'jpeg' ? 'jpeg' : 'png', quality, multiplier };
  const inspection = page && isRaster ? inspectExport(rasterOptions) : null;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const { pageCount, elementCount } = importJSON(text);
      setStatus(`已导入 ${pageCount} 页 / ${elementCount} 个元素`);
    } catch (err) {
      setStatus(`导入失败：${err instanceof Error ? err.message : 'JSON 格式无效'}`);
    }
  };

  const handleDownload = async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setProgress(0);
    setStatus('');
    try {
      if (format === 'json') {
        const text = exportJSON({ pretty: true });
        triggerDownload(new Blob([text], { type: 'application/json;charset=utf-8' }), 'design.json');
        setStatus('已下载 design.json');
      } else if (format === 'svg') {
        const svg = await exportSVG();
        triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'design.svg');
        setStatus('已下载 design.svg');
      } else {
        const blob = await exportImage({ ...rasterOptions, signal: controller.signal, onProgress: setProgress });
        triggerDownload(blob, `design.${format}`);
        setStatus(`已下载 design.${format}`);
      }
    } catch (err) {
      setStatus(controller.signal.aborted ? '已取消导出' : `导出失败：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleCopyJSON = async () => {
    try {
      const text = exportJSON({ pretty: true });
      await navigator.clipboard?.writeText(text);
      setStatus('已复制 JSON 到剪贴板');
    } catch {
      setStatus('复制失败，请直接下载 JSON');
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        aria-label="选择 JSON 文件"
        style={{ display: 'none' }}
        onChange={handleImportFile}
      />
      <button onClick={() => fileInputRef.current?.click()}>导入 JSON</button>

      <Popover label="导出 / 下载">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span>格式</span>
            <select aria-label="导出格式" value={format} onChange={e => setFormat(e.target.value as DownloadFormat)}>
              <option value="json">JSON (Schema v{SCHEMA_VERSION})</option>
              <option value="png">PNG</option>
              <option value="jpeg">JPEG</option>
              <option value="svg">SVG</option>
            </select>
          </label>

          {isRaster && (
            <>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  style={{ flex: 1 }}
                  aria-pressed={sizeMode === 'multiplier'}
                  onClick={() => setSizeMode('multiplier')}
                >
                  按倍率
                </button>
                <button
                  style={{ flex: 1 }}
                  aria-pressed={sizeMode === 'physical'}
                  onClick={() => setSizeMode('physical')}
                >
                  按尺寸 / DPI
                </button>
              </div>

              {sizeMode === 'multiplier' ? (
                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span>倍率</span>
                  <select aria-label="导出倍率" value={multiplier} onChange={e => setMultiplier(Number(e.target.value))}>
                    {MULTIPLIERS.map(m => (
                      <option key={m} value={m}>
                        {m}x
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input
                      type="number"
                      aria-label="物理宽度"
                      min={1}
                      value={physWidth}
                      onChange={e => setPhysWidth(Math.max(1, Number(e.target.value) || 1))}
                      style={{ width: 62 }}
                    />
                    <span>×</span>
                    <input
                      type="number"
                      aria-label="物理高度"
                      min={1}
                      value={physHeight}
                      onChange={e => setPhysHeight(Math.max(1, Number(e.target.value) || 1))}
                      style={{ width: 62 }}
                    />
                    <select aria-label="物理单位" value={unit} onChange={e => setUnit(e.target.value as PhysicalUnit)}>
                      <option value="cm">cm</option>
                      <option value="mm">mm</option>
                      <option value="in">in</option>
                      <option value="px">px</option>
                    </select>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span>DPI</span>
                    <select aria-label="导出 DPI" value={dpi} onChange={e => setDpi(Number(e.target.value))}>
                      {DPI_PRESETS.map(d => (
                        <option key={d} value={d}>
                          {d} DPI
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {format === 'jpeg' && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 40 }}>质量</span>
                  <input
                    type="range"
                    aria-label="导出质量"
                    min={20}
                    max={100}
                    value={Math.round(quality * 100)}
                    onChange={e => setQuality(Number(e.target.value) / 100)}
                    style={{ flex: 1, minWidth: 0 }}
                  />
                  <span style={{ width: 36, textAlign: 'right' }}>{Math.round(quality * 100)}%</span>
                </label>
              )}

              {inspection && (
                <div style={{ fontSize: 12, opacity: 0.75 }}>
                  尺寸：{inspection.width} × {inspection.height} px · 内存约 {formatMemory(inspection.estimatedMemoryBytes)}
                  {inspection.strategy === 'tiled' && ' · 分条导出'}
                </div>
              )}
              {inspection && !inspection.feasible && (
                <div style={{ fontSize: 12, color: '#b45309', whiteSpace: 'normal' }}>
                  超出客户端安全预算（{inspection.reason === 'EXCEEDS_MAX_SIDE' ? `单边上限 ${inspection.threshold.maxSide}px` : '总像素面积超限'}），建议改用 PNG（自动分条导出）或降低尺寸 / DPI。
                </div>
              )}
              {inspection && inspection.unverifiedImages.length > 0 && (
                <div style={{ fontSize: 12, opacity: 0.75, whiteSpace: 'normal' }}>
                  有 {inspection.unverifiedImages.length} 张图片的原图尚未加载，暂时无法检查清晰度。
                </div>
              )}
              {inspection && inspection.lowResolutionImages.length > 0 && (
                <div style={{ fontSize: 12, color: '#b45309', whiteSpace: 'normal' }}>
                  有 {inspection.lowResolutionImages.length} 张图片分辨率偏低（最低 {Math.min(...inspection.lowResolutionImages.map(i => i.effectiveDpi))} DPI），放大后可能发糊。
                </div>
              )}
            </>
          )}

          {format === 'json' && (
            <div style={{ fontSize: 12, opacity: 0.7, whiteSpace: 'normal' }}>
              导出完整多页 v2 文档结构，可直接通过「导入 JSON」重新渲染。
            </div>
          )}

          <div style={{ display: 'flex', gap: 6 }}>
            <button style={{ flex: 1 }} disabled={busy} onClick={handleDownload}>
              {busy ? (progress > 0 && progress < 1 ? `导出中 ${Math.round(progress * 100)}%` : '导出中...') : `下载 ${format.toUpperCase()}`}
            </button>
            {busy && isRaster && <button onClick={() => abortRef.current?.abort()}>取消</button>}
            {format === 'json' && <button onClick={handleCopyJSON}>复制</button>}
          </div>

          {status && (
            <div role="status" style={{ fontSize: 12, opacity: 0.85, whiteSpace: 'normal' }}>
              {status}
            </div>
          )}
        </div>
      </Popover>
    </>
  );
}
