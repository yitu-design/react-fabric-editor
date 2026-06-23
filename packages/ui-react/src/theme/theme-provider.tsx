/**
 * ThemeProvider — 可选的 React 包装器。
 *
 * 主题状态实际是 @ydesign/ui-tokens 的全局单例，本组件不强求使用——
 * 任何组件 useTheme() 都能拿到状态。提供 Provider 主要是为了：
 *   1. 心智一致性（"主题应该有个 Provider"）
 *   2. 允许在挂载时强制初始化 mode / preset（覆盖 localStorage 默认值）
 */
import { useEffect, type ReactNode } from 'react';
import { setTheme, type ThemeMode, type ThemePreset } from '@ydesign/ui-tokens/themes';

export interface ThemeProviderProps {
  /** 强制初始 mode（不传则读取 localStorage 或 light） */
  defaultMode?: ThemeMode;
  /** 强制初始 preset */
  defaultPreset?: ThemePreset;
  children: ReactNode;
}

export const ThemeProvider = ({ defaultMode, defaultPreset, children }: ThemeProviderProps): ReactNode => {
  useEffect(() => {
    if (defaultMode || defaultPreset) {
      setTheme({ mode: defaultMode, preset: defaultPreset });
    }
  }, [defaultMode, defaultPreset]);

  return children;
};
