/**
 * ThemeSwitcher — 主题切换器（demo / 文档 / 集成示例用）
 *
 * 提供两个独立小部件：
 *   1. <ModeToggle />  —— 单按钮切换明暗
 *   2. <PresetPicker /> —— 圆点列表选预设主色
 *   3. <ThemeSwitcher /> —— 上面两者的组合（最常用）
 *
 * 这些是参考实现，业务方完全可以基于 useTheme() 自己写更精美的版本。
 */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { useTheme } from './use-theme';
import type { ThemePreset } from '@ydesign/ui-tokens/themes';

const surfaceStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  padding: '4px 8px',
  borderRadius: 'var(--ydl-radius-lg, 8px)',
  background: 'var(--ydl-color-bg-elevated)',
  border: '1px solid var(--ydl-color-border)',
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
  transition: 'background-color var(--ydl-duration-fast, 100ms)',
};

const SunIcon = ({ size = 16 }: { size?: number }): ReactNode => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
  </svg>
);

const MoonIcon = ({ size = 16 }: { size?: number }): ReactNode => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
  </svg>
);

const CheckIcon = ({ size = 12, color }: { size?: number; color?: string }): ReactNode => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color || 'currentColor'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/** 单按钮切换 light / dark。 */
export const ModeToggle = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  const { mode, toggleMode } = useTheme();
  const [hover, setHover] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={toggleMode}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={mode === 'dark' ? 'Light mode' : 'Dark mode'}
      style={{
        ...iconButtonStyle,
        background: hover ? 'var(--ydl-color-fill-tertiary)' : 'transparent',
        ...style,
      }}
    >
      {mode === 'dark' ? <MoonIcon /> : <SunIcon />}
    </button>
  );
};

/** 主色预设选择器（圆点列表）。 */
export const PresetPicker = ({ className, style }: { className?: string; style?: CSSProperties }) => {
  const { mode, preset, setPreset, presets } = useTheme();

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
        const swatchColor = mode === 'dark' && p.colorDark ? p.colorDark : p.color;
        const isActive = p.id === preset;
        return (
          <PresetDot
            key={p.id}
            id={p.id}
            label={p.label}
            color={swatchColor}
            active={isActive}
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
