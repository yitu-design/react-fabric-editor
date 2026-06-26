export { ThemeProvider, type ThemeProviderProps } from './theme-provider';
export { useTheme, type UseThemeReturn } from './use-theme';
export { ThemeSwitcher, ModeToggle, PresetPicker } from './theme-switcher';

/* 为方便消费方一处 import，将 ui-tokens 的主题元数据 / 类型 re-export 出来 */
export {
  PRESETS,
  resolvePresetColor,
  resolveMode,
  getTheme,
  setTheme,
  subscribeTheme,
  toggleMode,
} from '@ydesign/ui-tokens/themes';
export type { ThemeMode, ResolvedThemeMode, ThemePreset, ThemeState, PresetMeta } from '@ydesign/ui-tokens/themes';
