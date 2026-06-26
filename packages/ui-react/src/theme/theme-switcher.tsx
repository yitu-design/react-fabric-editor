/**
 * ThemeSwitcher — 主题切换器（demo / 文档 / 集成示例用）
 *
 * 提供两个独立小部件：
 *   1. <ModeToggle />  —— 三段式明暗选择（light / dark / system，HeroUI 同款样式）
 *   2. <PresetPicker /> —— 圆点列表选预设主色
 *   3. <ThemeSwitcher /> —— 上面两者的组合（最常用）
 *
 * 这些是参考实现，业务方完全可以基于 useTheme() 自己写更精美的版本。
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from './use-theme';
import type { ThemeMode, ThemePreset } from '@ydesign/ui-tokens/themes';

const surfaceStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  padding: '4px 8px',
  borderRadius: 'var(--ydl-radius-lg, 8px)',
  background: 'var(--ydl-color-bg-elevated)',
  // border: '1px solid var(--ydl-color-border)',
  color: 'var(--ydl-color-text)',
  font: 'inherit',
  lineHeight: 1,
};

const iconButtonStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 28,
  height: 28,
  borderRadius: 'var(--ydl-radius-sm, 4px)',
  background: 'transparent',
  color: 'var(--ydl-color-text)',
  border: 'none',
  cursor: 'pointer',
  transition: 'background-color var(--ydl-duration-fast, 100ms), color var(--ydl-duration-fast, 100ms), box-shadow var(--ydl-duration-fast, 100ms)',
};

const modeSegmentContainerStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: 2,
  borderRadius: 9999,
  background: 'var(--ydl-color-fill-secondary)',
  gap: 2,
};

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

/** 三段式明暗选择器（light / dark / system），HeroUI 同款胶囊样式。 */
export const ModeToggle = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  const { mode, setMode } = useTheme();

  return (
    <div className={className} role="radiogroup" aria-label="Color scheme" style={{ ...modeSegmentContainerStyle, ...style }}>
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
            style={{
              ...iconButtonStyle,
              borderRadius: 9999,
              color: active ? 'var(--ydl-color-text)' : 'var(--ydl-color-text-tertiary)',
              background: active ? 'var(--ydl-color-bg-container)' : 'transparent',
              boxShadow: active ? '0 1px 2px rgba(0, 0, 0, 0.06)' : 'none',
            }}
          >
            <Icon size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
};

/** 主色预设选择器（圆点列表）。 */
export const PresetPicker = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  const { resolvedMode, preset, setPreset, presets } = useTheme();

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 6,
        padding: '4px 8px',
        ...style,
      }}
      role="radiogroup"
      aria-label="Theme preset"
    >
      {presets.map(p => {
        const swatchColor = resolvedMode === 'dark' && p.colorDark ? p.colorDark : p.color;
        const isActive = p.id === preset;
        return <PresetDot key={p.id} id={p.id} label={p.label} color={swatchColor} active={isActive} onSelect={setPreset} />;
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
      style={{
        position: 'relative',
        width: 22,
        height: 22,
        borderRadius: '50%',
        border: 'none',
        cursor: 'pointer',
        background: color,
        boxShadow: active
          ? `0 0 0 2px var(--ydl-color-bg-container), 0 0 0 4px ${color}`
          : hover
            ? '0 0 0 2px var(--ydl-color-fill-secondary)'
            : 'none',
        transition: 'box-shadow var(--ydl-duration-fast, 100ms), transform var(--ydl-duration-fast, 100ms)',
        transform: hover && !active ? 'scale(1.08)' : 'scale(1)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {active && <CheckIcon size={12} color="#fff" />}
    </button>
  );
};

/** ModeToggle + PresetPicker 的组合（HeroUI 同款形态）。 */
export const ThemeSwitcher = ({ style }: { style?: CSSProperties }) => {
  return (
    <div style={{ ...surfaceStyle, ...style }}>
      <ModeToggle />
      <span style={{ width: 1, height: 16, background: 'var(--ydl-color-border-secondary)' }} />
      <PresetPicker style={{ padding: 0 }} />
    </div>
  );
};
