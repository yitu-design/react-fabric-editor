import React, { useRef, useState } from 'react';
import { checkExportFeasibility, SCHEMA_VERSION, type ExportImageOptions } from '@ydesign/core/headless';
import { useCommand, usePages } from '@ydesign/react-editor/hooks';
import { Popover } from './Popover';

type DownloadFormat = 'json' | 'png' | 'jpeg' | 'svg';

const MULTIPLIERS = [1, 1.5, 2, 3] as const;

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

/** 顶部栏导入 JSON 与下载（JSON Schema / PNG / JPEG / SVG） */
export function ImportExportControls() {
  const { pages, activePageId } = usePages();
  const page = pages.find(p => p.id === activePageId) ?? pages[0];
  const exportJSON = useCommand<[{ pretty?: boolean }?], string>('exportJSON');
  const importJSON = useCommand<[string], { pageCount: number; elementCount: number }>('importJSON');
  const exportImage = useCommand<[ExportImageOptions?], Promise<Blob>>('exportImage');
  const exportSVG = useCommand<[], Promise<string>>('exportSVG');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [format, setFormat] = useState<DownloadFormat>('json');
  const [multiplier, setMultiplier] = useState<number>(1);
  const [quality, setQuality] = useState<number>(0.92);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const isRaster = format === 'png' || format === 'jpeg';
  const feasibility = page ? checkExportFeasibility(page.width, page.height, multiplier) : null;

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
    setBusy(true);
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
        const blob = await exportImage({ format, multiplier, quality });
        triggerDownload(blob, `design.${format}`);
        setStatus(`已下载 design.${format}`);
      }
    } catch (err) {
      setStatus(`导出失败：${err instanceof Error ? err.message : String(err)}`);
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
              {feasibility && (
                <div style={{ fontSize: 12, opacity: 0.75 }}>
                  尺寸：{feasibility.exportWidth} × {feasibility.exportHeight} px
                </div>
              )}
              {feasibility && !feasibility.feasible && (
                <div style={{ fontSize: 12, color: '#b45309', whiteSpace: 'normal' }}>
                  导出尺寸超过客户端建议上限（{feasibility.threshold.maxSide}px），建议降低倍率或导出 SVG。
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
              {busy ? '导出中...' : `下载 ${format.toUpperCase()}`}
            </button>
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
