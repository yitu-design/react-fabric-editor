/**
 * useTheme — React 侧的主题 hook（包装 @ydesign/ui-tokens 的 framework-agnostic API）。
 *
 * 状态来自 @ydesign/ui-tokens 的全局单例（持久化到 localStorage），
 * 任何组件订阅都会同步，无需 Context Provider 也能工作（但同时提供 ThemeProvider
 * 用于 React 心智一致性）。
 */
import { useSyncExternalStore } from 'react';
import {
  getTheme,
  setTheme,
  subscribeTheme,
  toggleMode,
  resolvePresetColor,
  PRESETS,
  type ThemeState,
  type ThemeMode,
  type ThemePreset,
  type PresetMeta,
} from '@ydesign/ui-tokens/themes';

export interface UseThemeReturn {
  /** 当前明暗模式 */
  mode: ThemeMode;
  /** 当前主色预设 */
  preset: ThemePreset;
  /** 当前预设在当前明暗下的实际主色（hex），可用于联动 antd ConfigProvider 等 */
  color: string;
  /** 全部预设元数据 */
  presets: readonly PresetMeta[];
  /** 设置明暗 */
  setMode: (mode: ThemeMode) => void;
  /** 设置预设 */
  setPreset: (preset: ThemePreset) => void;
  /** 一次性设置 */
  setTheme: (patch: Partial<ThemeState>) => void;
  /** 切换 light / dark */
  toggleMode: () => void;
}

const subscribe = (cb: () => void) => subscribeTheme(cb);
const getSnapshot = (): ThemeState => getTheme();
const getServerSnapshot = (): ThemeState => ({ mode: 'light', preset: 'default' });

export const useTheme = (): UseThemeReturn => {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    mode: state.mode,
    preset: state.preset,
    color: resolvePresetColor(state.preset, state.mode),
    presets: PRESETS,
    setMode: mode => setTheme({ mode }),
    setPreset: preset => setTheme({ preset }),
    setTheme,
    toggleMode,
  };
};
