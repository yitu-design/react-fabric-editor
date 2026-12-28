import React, { createContext, useContext, useMemo, useRef, useSyncExternalStore } from 'react';

import { getPresetVars, type ThemePreset } from '../theme/presets';

export type EditorThemeMode = 'light' | 'dark';

export interface EditorThemeConfig {
  /** 内置主色预设。也可传自定义名称作为 data-yd-theme 选择器，此时主色用 neutral */
  preset?: ThemePreset | (string & {});
  mode?: EditorThemeMode;
  /** 覆盖变量。`--` 开头的名称原样写入（如 `--primary`），其余加 `--yd-` 前缀 */
  tokens?: Record<string, string>;
}

type ScopeAttributes = { 'data-yd-theme': string; 'data-yd-mode': EditorThemeMode; style: React.CSSProperties };
type ThemeScope = { rootRef: React.RefObject<HTMLDivElement | null>; attributes: ScopeAttributes };

const ThemeScopeContext = createContext<ThemeScope | null>(null);

/** 主题根节点，供需要挂在编辑器内部的自定义弹层使用 */
export function useThemePortalContainer(): HTMLElement | null {
  return useContext(ThemeScopeContext)?.rootRef.current ?? null;
}

/**
 * 当前实例的主题属性。展开到挂在 body 下的弹层根节点，弹层即可继承实例主题，又不会被编辑器裁切。
 * 不在 EditorThemeScope 内时返回 undefined，弹层跟随整页主题。
 */
export function useThemeScopeAttributes(): ScopeAttributes | undefined {
  return useContext(ThemeScopeContext)?.attributes;
}

const isPageDark = () => document.documentElement.classList.contains('dark');
function subscribePageMode(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

/** 当前实例实际使用的明暗。在 EditorThemeScope 内取其 `mode`，否则跟随 `<html>` 的 `.dark` */
export function useResolvedThemeMode(): EditorThemeMode {
  const scope = useContext(ThemeScopeContext);
  const pageDark = useSyncExternalStore(subscribePageMode, isPageDark, () => false);
  return scope?.attributes['data-yd-mode'] ?? (pageDark ? 'dark' : 'light');
}

/**
 * 将主题配置转换为内联 CSS 变量：内置组件使用的主色，以及自建界面使用的 --yd-*，绝不修改宿主 document.documentElement。
 */
export function buildThemeCssVars(config: EditorThemeConfig): Record<string, string> {
  const mode = config.mode ?? 'light';
  const base: Record<string, string> = getPresetVars(config.preset ?? 'neutral', mode);
  Object.assign(
    base,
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
        }
  );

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
 * - 在根节点挂 data-yd-theme、data-yd-mode 和 CSS 变量，内置侧栏、工具栏等组件随之换肤
 * - 不修改宿主 <html> 的任何 class 或变量
 * - 内置弹层仍挂在 body 下，但带有所属实例的主题属性
 * - 不支持嵌套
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
  // tokens 常以字面量传入，按内容比较，避免每次渲染都更新全部弹层
  const tokensKey = JSON.stringify(tokens);
  const scope = useMemo<ThemeScope>(
    () => ({
      rootRef,
      attributes: {
        'data-yd-theme': preset,
        'data-yd-mode': mode,
        style: buildThemeCssVars({ preset, mode, tokens: tokensKey ? JSON.parse(tokensKey) : undefined }) as React.CSSProperties,
      },
    }),
    [preset, mode, tokensKey]
  );

  return (
    <ThemeScopeContext.Provider value={scope}>
      <div
        ref={rootRef}
        data-yd-editor-root=""
        {...scope.attributes}
        className={className}
        style={{ ...scope.attributes.style, ...style }}
      >
        {children}
      </div>
    </ThemeScopeContext.Provider>
  );
};
