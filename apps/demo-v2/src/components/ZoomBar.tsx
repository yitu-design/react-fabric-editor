import React from 'react';
import { useCommand, useEditorState } from '@ydesign/react-editor/hooks';

const PRESETS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3];

/** 画布底部缩放条 */
export function ZoomBar() {
  const zoom = useEditorState(s => s.session.viewport.zoom);
  const setZoom = useCommand<[number], void>('setZoom');
  const zoomIn = useCommand<[], void>('zoomIn');
  const zoomOut = useCommand<[], void>('zoomOut');
  const zoomToFit = useCommand<[], void>('zoomToFit');
  const zoomToActualSize = useCommand<[], void>('zoomToActualSize');
  const { min, max } = useCommand<[], { min: number; max: number }>('getZoomRange')();
  const isPreset = PRESETS.includes(zoom);

  return (
    <div
      role="toolbar"
      aria-label="缩放"
      style={{
        position: 'absolute',
        left: '50%',
        bottom: 16,
        transform: 'translateX(-50%)',
        zIndex: 10,
        display: 'flex',
        gap: 6,
        padding: 6,
        whiteSpace: 'nowrap',
        borderRadius: 8,
        border: '1px solid var(--yd-border)',
        background: 'var(--yd-bg)',
        color: 'var(--yd-fg)',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.12)',
      }}
    >
      <button aria-label="缩小" title="⌘/Ctrl + 滚轮" disabled={zoom <= min} onClick={() => zoomOut()}>
        −
      </button>
      <select
        aria-label="缩放比例"
        value={isPreset ? zoom : 'current'}
        onChange={e => setZoom(Number(e.target.value))}
      >
        {!isPreset && (
          <option value="current" disabled>
            {Math.round(zoom * 100)}%
          </option>
        )}
        {PRESETS.map(value => (
          <option key={value} value={value}>
            {value * 100}%
          </option>
        ))}
      </select>
      <button aria-label="放大" title="⌘/Ctrl + 滚轮" disabled={zoom >= max} onClick={() => zoomIn()}>
        ＋
      </button>
      <button onClick={() => zoomToFit()}>适合屏幕</button>
      <button onClick={() => zoomToActualSize()}>实际尺寸</button>
    </div>
  );
}
