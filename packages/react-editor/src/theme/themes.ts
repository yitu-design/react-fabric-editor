/**
 * 主题切换 API（framework-agnostic）
 *
 * 驱动两套变量，方便从 ui-tokens / ui-react 迁到 shadcn：
 * - shadcn：`.dark` + `--primary` / `--primary-foreground`
 * - 过渡期：`data-theme` / `data-preset` + `--ydl-color-primary*`（旧组件仍可用）
 *
 * 状态持久化到 localStorage。
 */

export type ThemeMode = 'light' | 'dark' | 'system';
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
  mode: ThemeMode;
  preset: ThemePreset;
  resolvedMode: ResolvedThemeMode;
}

export interface PresetMeta {
  id: ThemePreset;
  label: string;
  /** light 模式下的主色 */
  color: string;
  /** dark 模式下的主色（缺省则与 light 相同） */
  colorDark?: string;
}

export const PRESETS: readonly PresetMeta[] = [
  { id: 'default', label: 'Default', color: '#1677ff' },
  { id: 'sky', label: 'Sky', color: '#06b6d4' },
  { id: 'lavender', label: 'Lavender', color: '#a78bfa' },
  { id: 'mint', label: 'Mint', color: '#10b981' },
  { id: 'netflix', label: 'Netflix', color: '#e50914' },
  { id: 'uber', label: 'Uber', color: '#2c2c2c', colorDark: '#ededed' },
  { id: 'spotify', label: 'Spotify', color: '#1db954' },
  { id: 'coinbase', label: 'Coinbase', color: '#0052ff' },
  { id: 'airbnb', label: 'Airbnb', color: '#ff385c' },
  { id: 'discord', label: 'Discord', color: '#5865f2' },
  { id: 'rabbit', label: 'Rabbit', color: '#f59e0b' },
] as const;

export const resolvePresetColor = (preset: ThemePreset, mode: ResolvedThemeMode): string => {
  const meta = PRESETS.find(p => p.id === preset) ?? PRESETS[0]!;
  return mode === 'dark' && meta.colorDark ? meta.colorDark : meta.color;
};

const STORAGE_KEY = 'ydl-theme';
const DEFAULT_STATE: ThemeState = { mode: 'light', preset: 'default', resolvedMode: 'light' };
const VALID_MODES: ReadonlySet<ThemeMode> = new Set(['light', 'dark', 'system']);
const VALID_PRESETS: ReadonlySet<ThemePreset> = new Set(PRESETS.map(p => p.id));

const isBrowser = typeof document !== 'undefined' && typeof window !== 'undefined';

const getSystemPreference = (): ResolvedThemeMode => {
  if (!isBrowser) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const resolveMode = (mode: ThemeMode): ResolvedThemeMode =>
  mode === 'system' ? getSystemPreference() : mode;

const freeze = <T extends object>(obj: T): Readonly<T> => Object.freeze(obj);

const createState = (mode: ThemeMode, preset: ThemePreset): ThemeState =>
  freeze<ThemeState>({ mode, preset, resolvedMode: resolveMode(mode) });

const relativeLuminance = (hex: string): number => {
  const raw = hex.replace('#', '');
  if (raw.length !== 6) return 0;
  const channels = [0, 2, 4].map(i => parseInt(raw.slice(i, i + 2), 16) / 255);
  const linear = channels.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
};

const primaryForeground = (primaryHex: string): '#ffffff' | '#141414' =>
  relativeLuminance(primaryHex) > 0.55 ? '#141414' : '#ffffff';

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
    /* ignore */
  }
};

const applyToDOM = (state: ThemeState): void => {
  if (!isBrowser) return;
  const html = document.documentElement;
  const primary = resolvePresetColor(state.preset, state.resolvedMode);
  const foreground = primaryForeground(primary);

  // shadcn
  html.classList.toggle('dark', state.resolvedMode === 'dark');
  html.style.setProperty('--primary', primary);
  html.style.setProperty('--primary-foreground', foreground);

  // 过渡期：旧 ui-tokens / ui-react
  html.dataset.theme = state.resolvedMode;
  html.dataset.preset = state.preset;
  html.style.setProperty('--ydl-color-primary', primary);
  html.style.setProperty('--ydl-color-primary-fg', foreground);
};

let _state: Readonly<ThemeState> = (() => {
  const stored = readStorage();
  return createState(stored?.mode ?? DEFAULT_STATE.mode, stored?.preset ?? DEFAULT_STATE.preset);
})();

const listeners = new Set<(state: Readonly<ThemeState>) => void>();

const emit = (): void => {
  listeners.forEach(fn => {
    try {
      fn(_state);
    } catch {
      /* ignore listener errors */
    }
  });
};

if (isBrowser) {
  applyToDOM(_state);

  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const onSystemPreferenceChange = (): void => {
    if (_state.mode !== 'system') return;
    const nextResolved = getSystemPreference();
    if (nextResolved === _state.resolvedMode) return;
    _state = createState('system', _state.preset);
    applyToDOM(_state);
    emit();
  };
  media.addEventListener('change', onSystemPreferenceChange);
}

export const getTheme = (): Readonly<ThemeState> => _state;

export const setTheme = (patch: Partial<ThemeState>): Readonly<ThemeState> => {
  const nextMode: ThemeMode = patch.mode && VALID_MODES.has(patch.mode) ? patch.mode : _state.mode;
  const nextPreset: ThemePreset =
    patch.preset && VALID_PRESETS.has(patch.preset) ? patch.preset : _state.preset;
  const nextResolved = resolveMode(nextMode);
  if (nextMode === _state.mode && nextPreset === _state.preset && nextResolved === _state.resolvedMode) {
    return _state;
  }
  _state = createState(nextMode, nextPreset);
  applyToDOM(_state);
  writeStorage(_state);
  emit();
  return _state;
};

export const subscribeTheme = (fn: (state: Readonly<ThemeState>) => void): (() => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

export const toggleMode = (): Readonly<ThemeState> => {
  const order: ThemeMode[] = ['light', 'dark', 'system'];
  const idx = order.indexOf(_state.mode);
  const next = order[(idx + 1) % order.length]!;
  return setTheme({ mode: next });
};
