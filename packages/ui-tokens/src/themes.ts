/**
 * 主题切换 API（framework-agnostic）
 *
 * 通过修改 <html> 的 data-theme + data-preset 触发 CSS variable cascade，
 * 所有读取 var(--ydl-*) 的 UI 立刻跟随变化。
 *
 * 持久化到 localStorage，下次访问自动恢复。
 *
 * React 侧用 @ydesign/ui-react 的 useTheme hook 包装；
 * Vue 侧用 @ydesign/ui-vue 的 useTheme composable 包装。
 */

export type ThemeMode = 'light' | 'dark' | 'system';

/** 实际应用到 DOM / CSS 的明暗模式（system 会解析为 light 或 dark）。 */
export type ResolvedThemeMode = 'light' | 'dark';

export type ThemePreset =
  | 'default'
  | 'sky'
  | 'lavender'
  | 'mint'
  | 'netflix'
  | 'uber'
  | 'spotify'
  | 'coinbase'
  | 'airbnb'
  | 'discord'
  | 'rabbit';

export interface ThemeState {
  /** 用户选择的明暗偏好（含跟随系统） */
  mode: ThemeMode;
  preset: ThemePreset;
  /** 当前实际生效的明暗（mode=system 时随 OS 偏好变化） */
  resolvedMode: ResolvedThemeMode;
}

export interface PresetMeta {
  id: ThemePreset;
  label: string;
  /** 该预设在 light 模式下的主色值（可用于在 JS 里联动 antd ConfigProvider 等） */
  color: string;
  /** 在 dark 模式下的主色值（多数与 light 相同，uber 等特殊预设例外） */
  colorDark?: string;
}

export const PRESETS: readonly PresetMeta[] = [
  { id: 'default',  label: 'Default',  color: '#1677ff' },
  { id: 'sky',      label: 'Sky',      color: '#06b6d4' },
  { id: 'lavender', label: 'Lavender', color: '#a78bfa' },
  { id: 'mint',     label: 'Mint',     color: '#10b981' },
  { id: 'netflix',  label: 'Netflix',  color: '#e50914' },
  { id: 'uber',     label: 'Uber',     color: '#2c2c2c', colorDark: '#ededed' },
  { id: 'spotify',  label: 'Spotify',  color: '#1db954' },
  { id: 'coinbase', label: 'Coinbase', color: '#0052ff' },
  { id: 'airbnb',   label: 'Airbnb',   color: '#ff385c' },
  { id: 'discord',  label: 'Discord',  color: '#5865f2' },
  { id: 'rabbit',   label: 'Rabbit',   color: '#f59e0b' },
] as const;

/** 给定 preset + 实际明暗，返回该预设当前应显示的主色十六进制（用于 JS 侧联动）。 */
export const resolvePresetColor = (preset: ThemePreset, mode: ResolvedThemeMode): string => {
  const meta = PRESETS.find(p => p.id === preset) ?? PRESETS[0];
  return mode === 'dark' && meta.colorDark ? meta.colorDark : meta.color;
};

const STORAGE_KEY = 'ydl-theme';
const DEFAULT_STATE: ThemeState = { mode: 'light', preset: 'default', resolvedMode: 'light' };
const VALID_MODES: ReadonlySet<ThemeMode> = new Set(['light', 'dark', 'system'] as const);
const VALID_PRESETS: ReadonlySet<ThemePreset> = new Set(PRESETS.map(p => p.id));

const isBrowser = typeof document !== 'undefined' && typeof window !== 'undefined';

const getSystemPreference = (): ResolvedThemeMode => {
  if (!isBrowser) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/** 将用户偏好解析为实际明暗模式。 */
export const resolveMode = (mode: ThemeMode): ResolvedThemeMode =>
  mode === 'system' ? getSystemPreference() : mode;

/**
 * 不可变状态对象。整体替换、外层只读引用——这是 React 18
 * useSyncExternalStore 的硬性要求：getSnapshot 在状态未变时必须返回
 * **完全相同的引用**（=== 比较），否则会触发无限重渲染。
 */
const freeze = <T extends object>(obj: T): Readonly<T> => Object.freeze(obj);

const createState = (mode: ThemeMode, preset: ThemePreset): ThemeState =>
  freeze<ThemeState>({ mode, preset, resolvedMode: resolveMode(mode) });

const readStorage = (): Partial<ThemeState> | null => {
  if (!isBrowser) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ThemeState>;
    const mode = parsed.mode && VALID_MODES.has(parsed.mode) ? parsed.mode : undefined;
    const preset = parsed.preset && VALID_PRESETS.has(parsed.preset) ? parsed.preset : undefined;
    return mode || preset ? { mode, preset } : null;
  } catch {
    return null;
  }
};

const writeStorage = (state: ThemeState): void => {
  if (!isBrowser) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: state.mode, preset: state.preset }));
  } catch {
    /* localStorage 不可用（隐私模式 / quota 满）—— 静默忽略 */
  }
};

const applyToDOM = (state: ThemeState): void => {
  if (!isBrowser) return;
  const html = document.documentElement;
  html.dataset.theme = state.resolvedMode;
  html.dataset.preset = state.preset;
  // 主色实底按钮的前景色：浅色主色用深字，深色主色用白字（不依赖 color-contrast 浏览器支持）
  html.style.setProperty('--ydl-color-primary-fg', primaryForeground(resolvePresetColor(state.preset, state.resolvedMode)));
};

/** sRGB 相对亮度（WCAG），用于主色按钮前景反色 */
const relativeLuminance = (hex: string): number => {
  const raw = hex.replace('#', '');
  if (raw.length !== 6) return 0;
  const channels = [0, 2, 4].map(i => parseInt(raw.slice(i, i + 2), 16) / 255);
  const linear = channels.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
};

const primaryForeground = (primaryHex: string): '#ffffff' | '#141414' =>
  relativeLuminance(primaryHex) > 0.55 ? '#141414' : '#ffffff';

let _state: Readonly<ThemeState> = (() => {
  const stored = readStorage();
  return createState(stored?.mode ?? DEFAULT_STATE.mode, stored?.preset ?? DEFAULT_STATE.preset);
})();

const listeners = new Set<(state: Readonly<ThemeState>) => void>();

/** 浏览器侧首次加载即同步到 DOM（避免首屏闪烁），并监听系统明暗变化。 */
if (isBrowser) {
  applyToDOM(_state);

  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemPreferenceChange = (): void => {
    if (_state.mode !== 'system') return;
    const nextResolved = getSystemPreference();
    if (nextResolved === _state.resolvedMode) return;
    _state = createState('system', _state.preset);
    applyToDOM(_state);
    listeners.forEach(fn => {
      try {
        fn(_state);
      } catch {
        /* 单个监听器异常不应中断其他监听器 */
      }
    });
  };
  media.addEventListener('change', onSystemPreferenceChange);
}

/** 读取当前主题状态（snapshot）—— 返回稳定的不可变引用。 */
export const getTheme = (): Readonly<ThemeState> => _state;

/**
 * 修改主题（部分字段）。
 * 自动同步到 <html> data 属性、写入 localStorage、广播给订阅者。
 * 当 mode + preset 都未变时，**返回原引用**，对 useSyncExternalStore 友好。
 */
export const setTheme = (patch: Partial<ThemeState>): Readonly<ThemeState> => {
  const nextMode: ThemeMode = patch.mode && VALID_MODES.has(patch.mode) ? patch.mode : _state.mode;
  const nextPreset: ThemePreset = patch.preset && VALID_PRESETS.has(patch.preset) ? patch.preset : _state.preset;
  const nextResolved = resolveMode(nextMode);
  if (nextMode === _state.mode && nextPreset === _state.preset && nextResolved === _state.resolvedMode) return _state;
  _state = createState(nextMode, nextPreset);
  applyToDOM(_state);
  writeStorage(_state);
  listeners.forEach(fn => {
    try {
      fn(_state);
    } catch {
      /* 单个监听器异常不应中断其他监听器 */
    }
  });
  return _state;
};

/** 订阅主题变化，返回取消订阅函数。 */
export const subscribeTheme = (fn: (state: Readonly<ThemeState>) => void): (() => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** 循环切换 light → dark → system。 */
export const toggleMode = (): Readonly<ThemeState> => {
  const order: ThemeMode[] = ['light', 'dark', 'system'];
  const idx = order.indexOf(_state.mode);
  const next = order[(idx + 1) % order.length];
  return setTheme({ mode: next });
};
