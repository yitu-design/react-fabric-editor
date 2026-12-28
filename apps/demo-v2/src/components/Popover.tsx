import React, { useEffect, useRef, useState } from 'react';

/** 点击按钮展开的面板；点击外部或按 Esc 关闭 */
export function Popover({ label, disabled = false, children }: { label: string; disabled?: boolean; children: React.ReactNode | ((close: () => void) => React.ReactNode) }) {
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
            width: 240,
            fontSize: 13,
            whiteSpace: 'nowrap',
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--yd-border)',
            background: 'var(--yd-bg)',
            color: 'var(--yd-fg)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.16)',
          }}
        >
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </div>
  );
}
