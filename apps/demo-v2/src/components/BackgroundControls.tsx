import React from 'react';
import type { GradientPaint, Paint } from '@ydesign/core/headless';
import { useCommand, usePages } from '@ydesign/react-editor/hooks';

interface ColorParts {
  hex: string;
  alpha: number;
}

const FALLBACK: ColorParts = { hex: '#ffffff', alpha: 1 };

/** 把 CSS 颜色拆成 #rrggbb 与透明度，供颜色选择器与滑杆共用 */
function parseColor(color: string): ColorParts {
  const value = color.trim().toLowerCase();
  if (value === 'transparent') return { hex: '#000000', alpha: 0 };
  const hex = /^#([0-9a-f]{3,8})$/.exec(value);
  if (hex) {
    const d = hex[1];
    if (d.length === 3 || d.length === 4) {
      return {
        hex: `#${d.slice(0, 3).split('').map(c => c + c).join('')}`,
        alpha: d.length === 4 ? parseInt(d[3], 16) / 15 : 1,
      };
    }
    if (d.length === 6 || d.length === 8) {
      return { hex: `#${d.slice(0, 6)}`, alpha: d.length === 8 ? parseInt(d.slice(6), 16) / 255 : 1 };
    }
  }
  const fn = /^(?:rgb|rgba)\(([^)]+)\)$/.exec(value);
  if (fn) {
    const tokens = fn[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n || 0))).toString(16).padStart(2, '0');
    return { hex: `#${toHex(tokens[0])}${toHex(tokens[1])}${toHex(tokens[2])}`, alpha: tokens[3] ?? 1 };
  }
  return FALLBACK;
}

function toCssColor(parts: ColorParts): string {
  if (parts.alpha >= 1) return parts.hex;
  const r = parseInt(parts.hex.slice(1, 3), 16);
  const g = parseInt(parts.hex.slice(3, 5), 16);
  const b = parseInt(parts.hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${Number(parts.alpha.toFixed(2))})`;
}

function paintToCss(paint: Paint): string {
  if (typeof paint === 'string') return paint;
  const stops = paint.stops.map(stop => `${stop.color} ${Math.round(stop.offset * 100)}%`).join(', ');
  // 模型角度 0 = 左→右，与 CSS 的 90deg 等价
  return paint.type === 'radial' ? `radial-gradient(circle, ${stops})` : `linear-gradient(${(paint.angle ?? 0) + 90}deg, ${stops})`;
}

const PRESETS = ['#ffffff', '#fef3c7', '#e0f2fe', '#1e293b'];
const CHECKER = 'conic-gradient(#d6d6da 25%, #ffffff 0 50%, #d6d6da 0 75%, #ffffff 0)';

/** 画布设置中的背景编辑：纯色（含透明度）/ 渐变起止色、角度与类型 */
export function BackgroundControls() {
  const { pages, activePageId } = usePages();
  const activePage = pages.find(p => p.id === activePageId);
  const updatePage = useCommand('updatePage');
  if (!activePage) return null;

  const paint = activePage.background;
  const gradient: GradientPaint | null = typeof paint === 'string' ? null : paint;
  const solid: ColorParts = gradient ? parseColor(gradient.stops[0]?.color ?? '#ffffff') : parseColor(paint as string);
  const stops: [ColorParts, ColorParts] = gradient
    ? [
        parseColor(gradient.stops[0]?.color ?? '#ffffff'),
        parseColor(gradient.stops[gradient.stops.length - 1]?.color ?? '#2563eb'),
      ]
    : [
        { ...solid },
        { hex: '#2563eb', alpha: 1 },
      ];
  const angle = gradient?.angle ?? 0;
  const mergeKey = `page-background:${activePage.id}`;

  const setBackground = (next: Paint, merge = false) =>
    updatePage({ background: next }, merge ? mergeKey : undefined);
  const setSolid = (hex: string, alpha: number, merge = false) => setBackground(toCssColor({ hex, alpha }), merge);

  const setGradient = (patch: Partial<GradientPaint>, merge = false) => {
    const next: GradientPaint = {
      type: patch.type ?? gradient?.type ?? 'linear',
      angle: patch.angle ?? angle,
      stops: patch.stops ?? [
        { offset: 0, color: toCssColor(stops[0]) },
        { offset: 1, color: toCssColor(stops[1]) },
      ],
    };
    setBackground(next, merge);
  };
  const setStop = (index: 0 | 1, parts: ColorParts, merge = false) => {
    const nextStops = stops.map((s, i) => (i === index ? parts : s));
    setGradient(
      {
        stops: [
          { offset: 0, color: toCssColor(nextStops[0]) },
          { offset: 1, color: toCssColor(nextStops[1]) },
        ],
      },
      merge
    );
  };

  const tabStyle = (active: boolean): React.CSSProperties => ({
    flex: 1,
    padding: '5px 0',
    borderRadius: 6,
    cursor: 'pointer',
    fontWeight: active ? 600 : 400,
    border: '1px solid var(--yd-border)',
    background: active ? 'var(--yd-accent)' : 'transparent',
    color: active ? '#ffffff' : 'var(--yd-fg)',
  });
  const rowStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 6 };

  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        <button aria-pressed={!gradient} style={tabStyle(!gradient)} onClick={() => !gradient || setSolid(solid.hex, solid.alpha)}>
          纯色
        </button>
        <button
          aria-pressed={Boolean(gradient)}
          style={tabStyle(Boolean(gradient))}
          onClick={() =>
            gradient ||
            setBackground({
              type: 'linear',
              angle: 0,
              stops: [
                { offset: 0, color: toCssColor(solid) },
                { offset: 1, color: '#2563eb' },
              ],
            })
          }
        >
          渐变
        </button>
      </div>

      <div
        role="img"
        aria-label="背景预览"
        style={{
          position: 'relative',
          height: 52,
          borderRadius: 6,
          overflow: 'hidden',
          border: '1px solid var(--yd-border)',
          backgroundImage: CHECKER,
          backgroundSize: '16px 16px',
          marginBottom: 8,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, background: paintToCss(paint) }} />
      </div>

      {!gradient ? (
        <>
          <div style={rowStyle}>
            <input
              aria-label="背景颜色"
              type="color"
              value={solid.hex}
              onChange={e => setSolid(e.target.value, solid.alpha)}
              style={{ width: 36, height: 28, padding: 0, border: '1px solid var(--yd-border)', cursor: 'pointer' }}
            />
            <span style={{ width: 92 }}>{toCssColor(solid)}</span>
            <button onClick={() => setSolid(solid.hex, 0)}>透明背景</button>
          </div>
          <div style={{ ...rowStyle, marginTop: 8 }}>
            <span style={{ width: 44 }}>透明度</span>
            <input
              aria-label="背景透明度"
              type="range"
              min={0}
              max={100}
              value={Math.round(solid.alpha * 100)}
              onChange={e => setSolid(solid.hex, Number(e.target.value) / 100, true)}
              style={{ flex: 1, minWidth: 0 }}
            />
            <span style={{ width: 40, textAlign: 'right' }}>{Math.round(solid.alpha * 100)}%</span>
          </div>
          <div style={{ ...rowStyle, marginTop: 8 }}>
            {PRESETS.map(color => (
              <button
                key={color}
                title={color}
                aria-label={`背景色 ${color}`}
                onClick={() => setSolid(color, 1)}
                style={{
                  width: 20,
                  height: 20,
                  padding: 0,
                  borderRadius: 4,
                  background: color,
                  border: '1px solid var(--yd-border)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        </>
      ) : (
        <>
          <select
            aria-label="渐变类型"
            value={gradient.type}
            onChange={e => setGradient({ type: e.target.value as GradientPaint['type'] })}
            style={{ marginBottom: 8 }}
          >
            <option value="linear">线性渐变</option>
            <option value="radial">径向渐变</option>
          </select>
          {(['起点', '终点'] as const).map((label, index) => {
            const parts = stops[index];
            return (
              <div key={label} style={{ ...rowStyle, marginBottom: 6 }}>
                <span style={{ width: 28 }}>{label}</span>
                <input
                  aria-label={`渐变${label}颜色`}
                  type="color"
                  value={parts.hex}
                  onChange={e => setStop(index as 0 | 1, { ...parts, hex: e.target.value })}
                  style={{ width: 36, height: 28, padding: 0, border: '1px solid var(--yd-border)', cursor: 'pointer' }}
                />
                <input
                  aria-label={`渐变${label}透明度`}
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(parts.alpha * 100)}
                  onChange={e => setStop(index as 0 | 1, { ...parts, alpha: Number(e.target.value) / 100 }, true)}
                  style={{ flex: 1, minWidth: 0 }}
                />
                <span style={{ width: 40, textAlign: 'right' }}>{Math.round(parts.alpha * 100)}%</span>
              </div>
            );
          })}
          {gradient.type === 'linear' && (
            <div style={{ ...rowStyle, marginTop: 4 }}>
              <span style={{ width: 44 }}>角度</span>
              <input
                aria-label="渐变角度"
                type="range"
                min={0}
                max={360}
                value={angle}
                onChange={e => setGradient({ angle: Number(e.target.value) }, true)}
                style={{ flex: 1, minWidth: 0 }}
              />
              <input
                key={angle}
                aria-label="渐变角度数值"
                type="number"
                min={0}
                max={360}
                defaultValue={angle}
                onBlur={e => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v)) setGradient({ angle: ((v % 360) + 360) % 360 });
                }}
                style={{ width: 56 }}
              />
            </div>
          )}
          {stops.some(s => s.alpha < 1) && <div style={{ marginTop: 6, opacity: 0.65 }}>画板将显示棋盘格底纹</div>}
        </>
      )}
    </div>
  );
}
