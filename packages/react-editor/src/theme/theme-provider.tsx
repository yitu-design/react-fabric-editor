import { useEffect, type ReactNode } from 'react';
import { setTheme, type ThemeMode, type ThemePreset } from './themes';

export interface ThemeProviderProps {
  children?: ReactNode;
  defaultMode?: ThemeMode;
  defaultPreset?: ThemePreset;
}

/**
 * 可选。主题状态是模块级单例，不用 Provider 也能用 useTheme。
 * Provider 只用于在挂载时写入默认 mode / preset。
 */
export const ThemeProvider = ({ children, defaultMode, defaultPreset }: ThemeProviderProps) => {
  useEffect(() => {
    if (defaultMode || defaultPreset) {
      setTheme({
        ...(defaultMode ? { mode: defaultMode } : {}),
        ...(defaultPreset ? { preset: defaultPreset } : {}),
      });
    }
  }, [defaultMode, defaultPreset]);

  return <>{children}</>;
};
