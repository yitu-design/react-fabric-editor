import React, { createContext, useContext, useMemo, useRef } from 'react';

export type EditorThemeMode = 'light' | 'dark';

export interface EditorThemeConfig {
  preset?: string;
  mode?: EditorThemeMode;
  tokens?: Record<string, string>;
}

const ThemePortalContext = createContext<React.RefObject<HTMLDivElement | null> | null>(null);

export function useThemePortalContainer(): HTMLElement | null {
  const ref = useContext(ThemePortalContext);
  return ref?.current ?? null;
}

/**
 * 将主题配置转换为纯内联 CSS 变量对象（--yd-*），绝不修改宿主 document.documentElement。
 */
export function buildThemeCssVars(config: EditorThemeConfig): Record<string, string> {
  const mode = config.mode ?? 'light';
  const base: Record<string, string> =
    mode === 'dark'
      ? {
          '--yd-bg': '#18181b',
          '--yd-fg': '#fafafa',
          '--yd-border': '#27272a',
          '--yd-accent': '#3b82f6',
        }
      : {
          '--yd-bg': '#ffffff',
          '--yd-fg': '#09090b',
          '--yd-border': '#e4e4e7',
          '--yd-accent': '#2563eb',
        };

  for (const [k, v] of Object.entries(config.tokens ?? {})) {
    const varName = k.startsWith('--') ? k : `--yd-${k}`;
    base[varName] = v;
  }
  return base;
}

export interface EditorThemeScopeProps extends EditorThemeConfig {
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * 实例级主题隔离容器：
 * - 在根节点挂 data-yd-theme、data-yd-mode 与 --yd-* CSS 变量
 * - 不修改宿主 <html> 的任何 class 或变量
 * - 通过 ThemePortalContext 让弹层/Portal 挂载到对应实例根节点并继承主题
 */
export const EditorThemeScope: React.FC<EditorThemeScopeProps> = ({
  preset = 'default',
  mode = 'light',
  tokens,
  className,
  style,
  children,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cssVars = useMemo(() => buildThemeCssVars({ preset, mode, tokens }), [preset, mode, tokens]);

  return (
    <ThemePortalContext.Provider value={rootRef}>
      <div
        ref={rootRef}
        data-yd-editor-root=""
        data-yd-theme={preset}
        data-yd-mode={mode}
        className={className}
        style={{ ...(cssVars as React.CSSProperties), ...style }}
      >
        {children}
      </div>
    </ThemePortalContext.Provider>
  );
};
