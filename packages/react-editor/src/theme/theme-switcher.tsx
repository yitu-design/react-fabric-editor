/**
 * ThemeSwitcher — 明暗 + 主色预设切换（demo / 脚手架参考实现）
 *
 * 样式走 shadcn 语义变量（--background / --muted / --border / --foreground），
 * 逐步替换 ui-react 后仍可继续使用。
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from './use-theme';
import type { ThemeMode, ThemePreset } from './themes';
import { cn } from '@/lib/utils';

const MODE_OPTIONS: { id: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { id: 'light', label: '浅色', Icon: Sun },
  { id: 'dark', label: '深色', Icon: Moon },
  { id: 'system', label: '跟随系统', Icon: Monitor },
];

const CheckIcon = ({ size = 12, color }: { size?: number; color?: string }): ReactNode => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color || 'currentColor'}
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/** 三段式明暗选择（light / dark / system） */
export const ModeToggle = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  const { mode, setMode } = useTheme();

  return (
    <div
      className={cn('inline-flex items-center gap-0.5 rounded-full bg-muted p-0.5', className)}
      role="radiogroup"
      aria-label="Color scheme"
      style={style}
    >
      {MODE_OPTIONS.map(({ id, label, Icon }) => {
        const active = mode === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setMode(id)}
            className={cn(
              'inline-flex size-7 items-center justify-center rounded-full border-none bg-transparent text-muted-foreground transition-colors',
              active && 'bg-background text-foreground shadow-sm'
            )}
          >
            <Icon size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
};

/** 主色预设圆点选择器 */
export const PresetPicker = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  const { resolvedMode, preset, setPreset, presets } = useTheme();

  return (
    <div
      className={cn('inline-flex flex-wrap items-center gap-1.5 px-2 py-1', className)}
      style={style}
      role="radiogroup"
      aria-label="Theme preset"
    >
      {presets.map(p => {
        const swatchColor = resolvedMode === 'dark' && p.colorDark ? p.colorDark : p.color;
        return (
          <PresetDot
            key={p.id}
            id={p.id}
            label={p.label}
            color={swatchColor}
            active={p.id === preset}
            onSelect={setPreset}
          />
        );
      })}
    </div>
  );
};

const PresetDot = ({
  id,
  label,
  color,
  active,
  onSelect,
}: {
  id: ThemePreset;
  label: string;
  color: string;
  active: boolean;
  onSelect: (id: ThemePreset) => void;
}) => {
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={label}
      title={label}
      onClick={() => onSelect(id)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="relative inline-flex size-[22px] cursor-pointer items-center justify-center rounded-full border-none transition-transform"
      style={{
        background: color,
        boxShadow: active
          ? `0 0 0 2px var(--background), 0 0 0 4px ${color}`
          : hover
            ? '0 0 0 2px var(--muted)'
            : 'none',
        transform: hover && !active ? 'scale(1.08)' : 'scale(1)',
      }}
    >
      {active ? <CheckIcon size={12} color="#fff" /> : null}
    </button>
  );
};

/** ModeToggle + PresetPicker */
export const ThemeSwitcher = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-lg bg-card px-2 py-1 text-card-foreground',
        className
      )}
      style={style}
    >
      <ModeToggle />
      <span className="h-4 w-px bg-border" aria-hidden="true" />
      <PresetPicker className="p-0" />
    </div>
  );
};
