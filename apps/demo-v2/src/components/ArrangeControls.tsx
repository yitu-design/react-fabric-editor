import React, { useEffect, useRef, useState } from 'react';
import type { AlignMode, ArrangeMode, DistributeDirection } from '@ydesign/core/headless';
import { useCommand, usePages, useSelection } from '@ydesign/react-editor/hooks';

const ARRANGE: ReadonlyArray<[ArrangeMode, string]> = [
  ['forward', '上移一层'],
  ['backward', '下移一层'],
  ['front', '置顶'],
  ['back', '置底'],
];

const ALIGN: ReadonlyArray<[AlignMode, string]> = [
  ['left', '向左对齐'],
  ['top', '向上对齐'],
  ['center', '水平居中'],
  ['middle', '垂直居中'],
  ['right', '向右对齐'],
  ['bottom', '向下对齐'],
];

const DISTRIBUTE: ReadonlyArray<[DistributeDirection, string]> = [
  ['vertical', '垂直分布'],
  ['horizontal', '水平分布'],
];

const gridStyle: React.CSSProperties = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 };
const dividerStyle: React.CSSProperties = { height: 1, margin: '10px 0', background: 'var(--yd-border)' };

/** 点击按钮展开的面板；点击外部或按 Esc 关闭 */
function Popover({ label, disabled, children }: { label: string; disabled: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const visible = open && !disabled;

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!visible) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // 只关闭面板，不触发编辑器的“取消选中”
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [visible]);

  return (
    <div ref={rootRef} style={{ position: 'relative' }}>
      <button aria-expanded={visible} disabled={disabled} onClick={() => setOpen(v => !v)}>
        {label}
      </button>
      {visible && (
        <div
          role="dialog"
          aria-label={label}
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: 0,
            zIndex: 20,
            width: 220,
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--yd-border)',
            background: 'var(--yd-bg)',
            color: 'var(--yd-fg)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16)',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

/** 位置面板：图层顺序、对齐、分布 */
export function PositionPanel() {
  const { elements } = useSelection();
  const arrange = useCommand<[ArrangeMode], void>('arrangeSelection');
  const align = useCommand<[AlignMode], void>('alignSelection');
  const distribute = useCommand<[DistributeDirection], void>('distributeSelection');
  const { pages, activePageId } = usePages();
  const movable = elements.filter(el => !el.locked).length;

  // 选中元素已连续占据最上/最下层时，继续上移/下移不会有变化
  const layers = pages.find(p => p.id === activePageId)?.children ?? [];
  const selected = new Set(elements.map(el => el.id));
  const atTop = layers.slice(-selected.size).every(el => selected.has(el.id));
  const atBottom = layers.slice(0, selected.size).every(el => selected.has(el.id));
  const isArrangeDisabled = (mode: ArrangeMode) => (mode === 'forward' || mode === 'front' ? atTop : atBottom);

  return (
    <Popover label="位置" disabled={elements.length === 0}>
      <div style={gridStyle}>
        {ARRANGE.map(([mode, text]) => (
          <button key={mode} disabled={isArrangeDisabled(mode)} onClick={() => arrange(mode)}>
            {text}
          </button>
        ))}
      </div>
      <div style={dividerStyle} />
      <div style={gridStyle}>
        {ALIGN.map(([mode, text]) => (
          <button key={mode} disabled={movable === 0} onClick={() => align(mode)}>
            {text}
          </button>
        ))}
      </div>
      <div style={dividerStyle} />
      <div style={gridStyle}>
        {DISTRIBUTE.map(([direction, text]) => (
          <button
            key={direction}
            disabled={movable < 3}
            title="至少选中 3 个未锁定元素"
            onClick={() => distribute(direction)}
          >
            {text}
          </button>
        ))}
      </div>
    </Popover>
  );
}

export function OpacityControl() {
  const { elements } = useSelection();
  const setOpacity = useCommand<[number], void>('setSelectionOpacity');
  const percent = Math.round((elements[0]?.opacity ?? 1) * 100);

  return (
    <Popover label="透明度" disabled={elements.length === 0}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
        <input
          type="range"
          aria-label="透明度数值"
          min={0}
          max={100}
          value={percent}
          onChange={e => setOpacity(Number(e.target.value) / 100)}
          style={{ flex: 1, minWidth: 0 }}
        />
        <span style={{ width: 40, textAlign: 'right' }}>{percent}%</span>
      </label>
    </Popover>
  );
}
