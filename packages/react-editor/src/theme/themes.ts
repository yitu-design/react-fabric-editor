/**
 * 主题切换 API（framework-agnostic）
 *
 * 使用 shadcn 的 `.dark` 和语义 CSS 变量驱动主题。
 *
 * 状态持久化到 localStorage。
 */

import { PRESETS, getPresetVars, type ResolvedThemeMode, type ThemePreset } from './presets';

export { PRESETS, resolvePresetColor, type PresetMeta, type ResolvedThemeMode, type ThemePreset } from './presets';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeState {
  mode: ThemeMode;
  preset: ThemePreset;
  resolvedMode: ResolvedThemeMode;
}

const STORAGE_KEY = 'ydl-theme';
const DEFAULT_STATE: ThemeState = { mode: 'light', preset: 'neutral', resolvedMode: 'light' };
const VALID_MODES: ReadonlySet<ThemeMode> = new Set(['light', 'dark', 'system']);
const VALID_PRESETS: ReadonlySet<ThemePreset> = new Set(PRESETS.map(p => p.id));
/** 旧预设名（含已下线的主色）映射到当前保留的四个主题 */
const LEGACY_PRESET_MAP: Record<string, ThemePreset> = {
  default: 'neutral',
  uber: 'neutral',
  amber: 'yellow',
  orange: 'yellow',
  lime: 'yellow',
  rabbit: 'yellow',
  cyan: 'blue',
  sky: 'blue',
  teal: 'blue',
  indigo: 'blue',
  coinbase: 'blue',
  discord: 'blue',
  emerald: 'blue',
  green: 'blue',
  mint: 'blue',
  spotify: 'blue',
  rose: 'red',
  pink: 'red',
  fuchsia: 'red',
  purple: 'red',
  violet: 'red',
  lavender: 'red',
  airbnb: 'red',
  netflix: 'red',
};

const isBrowser = typeof document !== 'undefined' && typeof window !== 'undefined';

const getSystemPreference = (): ResolvedThemeMode => {
  if (!isBrowser) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const resolveMode = (mode: ThemeMode): ResolvedThemeMode => (mode === 'system' ? getSystemPreference() : mode);

const freeze = <T extends object>(obj: T): Readonly<T> => Object.freeze(obj);

const createState = (mode: ThemeMode, preset: ThemePreset): ThemeState => freeze<ThemeState>({ mode, preset, resolvedMode: resolveMode(mode) });

const readStorage = (): Partial<ThemeState> | null => {
  if (!isBrowser) return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ThemeState>;
    const mode = parsed.mode && VALID_MODES.has(parsed.mode) ? parsed.mode : undefined;
    const storedPreset = typeof parsed.preset === 'string' ? parsed.preset : undefined;
    const migratedPreset = storedPreset ? LEGACY_PRESET_MAP[storedPreset] : undefined;
    const preset = storedPreset && VALID_PRESETS.has(storedPreset as ThemePreset) ? (storedPreset as ThemePreset) : migratedPreset;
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
  html.classList.toggle('dark', state.resolvedMode === 'dark');
  for (const [name, value] of Object.entries(getPresetVars(state.preset, state.resolvedMode))) html.style.setProperty(name, value);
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
  const nextPreset: ThemePreset = patch.preset && VALID_PRESETS.has(patch.preset) ? patch.preset : _state.preset;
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
