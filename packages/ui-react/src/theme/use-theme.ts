/**
 * useTheme — React 侧的主题 hook（包装 @ydesign/ui-tokens 的 framework-agnostic API）。
 *
 * 状态来自 @ydesign/ui-tokens 的全局单例（持久化到 localStorage），
 * 任何组件订阅都会同步，无需 Context Provider 也能工作（但同时提供 ThemeProvider
 * 用于 React 心智一致性）。
 */
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import {
  getTheme,
  setTheme as setThemeImpl,
  subscribeTheme,
  toggleMode as toggleModeImpl,
  resolvePresetColor,
  PRESETS,
  type ThemeState,
  type ThemeMode,
  type ResolvedThemeMode,
  type ThemePreset,
  type PresetMeta,
} from '@ydesign/ui-tokens/themes';

export interface UseThemeReturn {
  /** 用户选择的明暗偏好（light / dark / system） */
  mode: ThemeMode;
  /** 当前实际生效的明暗（system 时随 OS 变化） */
  resolvedMode: ResolvedThemeMode;
  /** 当前主色预设 */
  preset: ThemePreset;
  /** 当前预设在当前明暗下的实际主色（hex），可用于联动 antd ConfigProvider 等 */
  color: string;
  /** 全部预设元数据 */
  presets: readonly PresetMeta[];
  /** 设置明暗偏好 */
  setMode: (mode: ThemeMode) => void;
  /** 设置预设 */
  setPreset: (preset: ThemePreset) => void;
  /** 一次性设置 */
  setTheme: (patch: Partial<ThemeState>) => void;
  /** 循环切换 light → dark → system */
  toggleMode: () => void;
}

const subscribe = (cb: () => void) => subscribeTheme(cb);
/**
 * 关键：返回 ui-tokens 的不可变 state 引用。
 * 在没有 setTheme 调用的情况下引用稳定（=== 比较），符合
 * useSyncExternalStore 对 getSnapshot 的稳定性约束，避免无限重渲染。
 */
const getSnapshot = (): Readonly<ThemeState> => getTheme();
const FALLBACK_SNAPSHOT: Readonly<ThemeState> = Object.freeze({
  mode: 'light' as const,
  preset: 'default' as const,
  resolvedMode: 'light' as const,
});
const getServerSnapshot = (): Readonly<ThemeState> => FALLBACK_SNAPSHOT;

export const useTheme = (): UseThemeReturn => {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setMode = useCallback((mode: ThemeMode) => {
    setThemeImpl({ mode });
  }, []);
  const setPreset = useCallback((preset: ThemePreset) => {
    setThemeImpl({ preset });
  }, []);
  const setTheme = useCallback((patch: Partial<ThemeState>) => {
    setThemeImpl(patch);
  }, []);
  const toggleMode = useCallback(() => {
    toggleModeImpl();
  }, []);

  return useMemo<UseThemeReturn>(
    () => ({
      mode: state.mode,
      resolvedMode: state.resolvedMode,
      preset: state.preset,
      color: resolvePresetColor(state.preset, state.resolvedMode),
      presets: PRESETS,
      setMode,
      setPreset,
      setTheme,
      toggleMode,
    }),
    [state, setMode, setPreset, setTheme, toggleMode]
  );
};
