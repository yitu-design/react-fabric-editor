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
} from './themes';

export interface UseThemeReturn {
  mode: ThemeMode;
  resolvedMode: ResolvedThemeMode;
  preset: ThemePreset;
  /** 当前预设在当前明暗下的 shadcn primary 色值 */
  color: string;
  presets: readonly PresetMeta[];
  setMode: (mode: ThemeMode) => void;
  setPreset: (preset: ThemePreset) => void;
  setTheme: (patch: Partial<ThemeState>) => void;
  toggleMode: () => void;
}

const subscribe = (cb: () => void) => subscribeTheme(cb);
const getSnapshot = (): Readonly<ThemeState> => getTheme();
const FALLBACK_SNAPSHOT: Readonly<ThemeState> = Object.freeze({
  mode: 'light' as const,
  preset: 'neutral' as const,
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
