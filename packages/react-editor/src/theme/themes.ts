/**
 * 主题切换 API（framework-agnostic）
 *
 * 使用 shadcn 的 `.dark` 和语义 CSS 变量驱动主题。
 *
 * 状态持久化到 localStorage。
 */

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedThemeMode = 'light' | 'dark';

export type ThemePreset =
  | 'neutral'
  | 'amber'
  | 'blue'
  | 'cyan'
  | 'emerald'
  | 'fuchsia'
  | 'green'
  | 'indigo'
  | 'lime'
  | 'orange'
  | 'pink'
  | 'purple'
  | 'red'
  | 'rose'
  | 'sky'
  | 'teal'
  | 'violet'
  | 'yellow';

export interface ThemeState {
  mode: ThemeMode;
  preset: ThemePreset;
  resolvedMode: ResolvedThemeMode;
}

export interface PresetMeta {
  id: ThemePreset;
  label: string;
  /** shadcn light 模式下的 primary */
  color: string;
  /** shadcn dark 模式下的 primary */
  colorDark: string;
  foreground: string;
  foregroundDark: string;
  sidebarColor: string;
  sidebarColorDark: string;
  sidebarForeground: string;
  sidebarForegroundDark: string;
}

export const PRESETS: readonly PresetMeta[] = [
  {
    id: 'neutral',
    label: 'Neutral',
    color: 'oklch(0.205 0 0)',
    colorDark: 'oklch(0.922 0 0)',
    foreground: 'oklch(0.985 0 0)',
    foregroundDark: 'oklch(0.205 0 0)',
    sidebarColor: 'oklch(0.205 0 0)',
    sidebarColorDark: 'oklch(0.488 0.243 264.376)',
    sidebarForeground: 'oklch(0.985 0 0)',
    sidebarForegroundDark: 'oklch(0.985 0 0)',
  },
  {
    id: 'amber',
    label: 'Amber',
    color: 'oklch(0.555 0.163 48.998)',
    colorDark: 'oklch(0.473 0.137 46.201)',
    foreground: 'oklch(0.987 0.022 95.277)',
    foregroundDark: 'oklch(0.987 0.022 95.277)',
    sidebarColor: 'oklch(0.666 0.179 58.318)',
    sidebarColorDark: 'oklch(0.769 0.188 70.08)',
    sidebarForeground: 'oklch(0.987 0.022 95.277)',
    sidebarForegroundDark: 'oklch(0.279 0.077 45.635)',
  },
  {
    id: 'blue',
    label: 'Blue',
    color: 'oklch(0.488 0.243 264.376)',
    colorDark: 'oklch(0.424 0.199 265.638)',
    foreground: 'oklch(0.97 0.014 254.604)',
    foregroundDark: 'oklch(0.97 0.014 254.604)',
    sidebarColor: 'oklch(0.546 0.245 262.881)',
    sidebarColorDark: 'oklch(0.623 0.214 259.815)',
    sidebarForeground: 'oklch(0.97 0.014 254.604)',
    sidebarForegroundDark: 'oklch(0.97 0.014 254.604)',
  },
  {
    id: 'cyan',
    label: 'Cyan',
    color: 'oklch(0.52 0.105 223.128)',
    colorDark: 'oklch(0.45 0.085 224.283)',
    foreground: 'oklch(0.984 0.019 200.873)',
    foregroundDark: 'oklch(0.984 0.019 200.873)',
    sidebarColor: 'oklch(0.609 0.126 221.723)',
    sidebarColorDark: 'oklch(0.715 0.143 215.221)',
    sidebarForeground: 'oklch(0.984 0.019 200.873)',
    sidebarForegroundDark: 'oklch(0.302 0.056 229.695)',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    color: 'oklch(0.508 0.118 165.612)',
    colorDark: 'oklch(0.432 0.095 166.913)',
    foreground: 'oklch(0.979 0.021 166.113)',
    foregroundDark: 'oklch(0.979 0.021 166.113)',
    sidebarColor: 'oklch(0.596 0.145 163.225)',
    sidebarColorDark: 'oklch(0.696 0.17 162.48)',
    sidebarForeground: 'oklch(0.979 0.021 166.113)',
    sidebarForegroundDark: 'oklch(0.262 0.051 172.552)',
  },
  {
    id: 'fuchsia',
    label: 'Fuchsia',
    color: 'oklch(0.518 0.253 323.949)',
    colorDark: 'oklch(0.452 0.211 324.591)',
    foreground: 'oklch(0.977 0.017 320.058)',
    foregroundDark: 'oklch(0.977 0.017 320.058)',
    sidebarColor: 'oklch(0.591 0.293 322.896)',
    sidebarColorDark: 'oklch(0.667 0.295 322.15)',
    sidebarForeground: 'oklch(0.977 0.017 320.058)',
    sidebarForegroundDark: 'oklch(0.977 0.017 320.058)',
  },
  {
    id: 'green',
    label: 'Green',
    color: 'oklch(0.527 0.154 150.069)',
    colorDark: 'oklch(0.448 0.119 151.328)',
    foreground: 'oklch(0.982 0.018 155.826)',
    foregroundDark: 'oklch(0.982 0.018 155.826)',
    sidebarColor: 'oklch(0.627 0.194 149.214)',
    sidebarColorDark: 'oklch(0.723 0.219 149.579)',
    sidebarForeground: 'oklch(0.982 0.018 155.826)',
    sidebarForegroundDark: 'oklch(0.982 0.018 155.826)',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    color: 'oklch(0.457 0.24 277.023)',
    colorDark: 'oklch(0.398 0.195 277.366)',
    foreground: 'oklch(0.962 0.018 272.314)',
    foregroundDark: 'oklch(0.962 0.018 272.314)',
    sidebarColor: 'oklch(0.511 0.262 276.966)',
    sidebarColorDark: 'oklch(0.585 0.233 277.117)',
    sidebarForeground: 'oklch(0.962 0.018 272.314)',
    sidebarForegroundDark: 'oklch(0.962 0.018 272.314)',
  },
  {
    id: 'lime',
    label: 'Lime',
    color: 'oklch(0.841 0.238 128.85)',
    colorDark: 'oklch(0.768 0.233 130.85)',
    foreground: 'oklch(0.405 0.101 131.063)',
    foregroundDark: 'oklch(0.405 0.101 131.063)',
    sidebarColor: 'oklch(0.648 0.2 131.684)',
    sidebarColorDark: 'oklch(0.768 0.233 130.85)',
    sidebarForeground: 'oklch(0.986 0.031 120.757)',
    sidebarForegroundDark: 'oklch(0.274 0.072 132.109)',
  },
  {
    id: 'orange',
    label: 'Orange',
    color: 'oklch(0.553 0.195 38.402)',
    colorDark: 'oklch(0.47 0.157 37.304)',
    foreground: 'oklch(0.98 0.016 73.684)',
    foregroundDark: 'oklch(0.98 0.016 73.684)',
    sidebarColor: 'oklch(0.646 0.222 41.116)',
    sidebarColorDark: 'oklch(0.705 0.213 47.604)',
    sidebarForeground: 'oklch(0.98 0.016 73.684)',
    sidebarForegroundDark: 'oklch(0.98 0.016 73.684)',
  },
  {
    id: 'pink',
    label: 'Pink',
    color: 'oklch(0.525 0.223 3.958)',
    colorDark: 'oklch(0.459 0.187 3.815)',
    foreground: 'oklch(0.971 0.014 343.198)',
    foregroundDark: 'oklch(0.971 0.014 343.198)',
    sidebarColor: 'oklch(0.592 0.249 0.584)',
    sidebarColorDark: 'oklch(0.656 0.241 354.308)',
    sidebarForeground: 'oklch(0.971 0.014 343.198)',
    sidebarForegroundDark: 'oklch(0.971 0.014 343.198)',
  },
  {
    id: 'purple',
    label: 'Purple',
    color: 'oklch(0.496 0.265 301.924)',
    colorDark: 'oklch(0.438 0.218 303.724)',
    foreground: 'oklch(0.977 0.014 308.299)',
    foregroundDark: 'oklch(0.977 0.014 308.299)',
    sidebarColor: 'oklch(0.558 0.288 302.321)',
    sidebarColorDark: 'oklch(0.627 0.265 303.9)',
    sidebarForeground: 'oklch(0.977 0.014 308.299)',
    sidebarForegroundDark: 'oklch(0.977 0.014 308.299)',
  },
  {
    id: 'red',
    label: 'Red',
    color: 'oklch(0.505 0.213 27.518)',
    colorDark: 'oklch(0.444 0.177 26.899)',
    foreground: 'oklch(0.971 0.013 17.38)',
    foregroundDark: 'oklch(0.971 0.013 17.38)',
    sidebarColor: 'oklch(0.577 0.245 27.325)',
    sidebarColorDark: 'oklch(0.637 0.237 25.331)',
    sidebarForeground: 'oklch(0.971 0.013 17.38)',
    sidebarForegroundDark: 'oklch(0.971 0.013 17.38)',
  },
  {
    id: 'rose',
    label: 'Rose',
    color: 'oklch(0.514 0.222 16.935)',
    colorDark: 'oklch(0.455 0.188 13.697)',
    foreground: 'oklch(0.969 0.015 12.422)',
    foregroundDark: 'oklch(0.969 0.015 12.422)',
    sidebarColor: 'oklch(0.586 0.253 17.585)',
    sidebarColorDark: 'oklch(0.645 0.246 16.439)',
    sidebarForeground: 'oklch(0.969 0.015 12.422)',
    sidebarForegroundDark: 'oklch(0.969 0.015 12.422)',
  },
  {
    id: 'sky',
    label: 'Sky',
    color: 'oklch(0.5 0.134 242.749)',
    colorDark: 'oklch(0.443 0.11 240.79)',
    foreground: 'oklch(0.977 0.013 236.62)',
    foregroundDark: 'oklch(0.977 0.013 236.62)',
    sidebarColor: 'oklch(0.588 0.158 241.966)',
    sidebarColorDark: 'oklch(0.685 0.169 237.323)',
    sidebarForeground: 'oklch(0.977 0.013 236.62)',
    sidebarForegroundDark: 'oklch(0.293 0.066 243.157)',
  },
  {
    id: 'teal',
    label: 'Teal',
    color: 'oklch(0.511 0.096 186.391)',
    colorDark: 'oklch(0.437 0.078 188.216)',
    foreground: 'oklch(0.984 0.014 180.72)',
    foregroundDark: 'oklch(0.984 0.014 180.72)',
    sidebarColor: 'oklch(0.6 0.118 184.704)',
    sidebarColorDark: 'oklch(0.704 0.14 182.503)',
    sidebarForeground: 'oklch(0.984 0.014 180.72)',
    sidebarForegroundDark: 'oklch(0.277 0.046 192.524)',
  },
  {
    id: 'violet',
    label: 'Violet',
    color: 'oklch(0.491 0.27 292.581)',
    colorDark: 'oklch(0.432 0.232 292.759)',
    foreground: 'oklch(0.969 0.016 293.756)',
    foregroundDark: 'oklch(0.969 0.016 293.756)',
    sidebarColor: 'oklch(0.541 0.281 293.009)',
    sidebarColorDark: 'oklch(0.606 0.25 292.717)',
    sidebarForeground: 'oklch(0.969 0.016 293.756)',
    sidebarForegroundDark: 'oklch(0.969 0.016 293.756)',
  },
  {
    id: 'yellow',
    label: 'Yellow',
    color: 'oklch(0.852 0.199 91.936)',
    colorDark: 'oklch(0.795 0.184 86.047)',
    foreground: 'oklch(0.421 0.095 57.708)',
    foregroundDark: 'oklch(0.421 0.095 57.708)',
    sidebarColor: 'oklch(0.681 0.162 75.834)',
    sidebarColorDark: 'oklch(0.795 0.184 86.047)',
    sidebarForeground: 'oklch(0.987 0.026 102.212)',
    sidebarForegroundDark: 'oklch(0.987 0.026 102.212)',
  },
] as const;

export const resolvePresetColor = (preset: ThemePreset, mode: ResolvedThemeMode): string => {
  const meta = PRESETS.find(p => p.id === preset) ?? PRESETS[0]!;
  return mode === 'dark' ? meta.colorDark : meta.color;
};

const STORAGE_KEY = 'ydl-theme';
const DEFAULT_STATE: ThemeState = { mode: 'light', preset: 'neutral', resolvedMode: 'light' };
const VALID_MODES: ReadonlySet<ThemeMode> = new Set(['light', 'dark', 'system']);
const VALID_PRESETS: ReadonlySet<ThemePreset> = new Set(PRESETS.map(p => p.id));
const LEGACY_PRESET_MAP: Record<string, ThemePreset> = {
  default: 'neutral',
  lavender: 'violet',
  mint: 'emerald',
  netflix: 'red',
  spotify: 'green',
  coinbase: 'blue',
  airbnb: 'rose',
  discord: 'indigo',
  rabbit: 'amber',
  uber: 'neutral',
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
  const preset = PRESETS.find(item => item.id === state.preset) ?? PRESETS[0]!;
  const isDark = state.resolvedMode === 'dark';
  const primary = isDark ? preset.colorDark : preset.color;
  const foreground = isDark ? preset.foregroundDark : preset.foreground;
  const sidebarPrimary = isDark ? preset.sidebarColorDark : preset.sidebarColor;
  const sidebarPrimaryForeground = isDark ? preset.sidebarForegroundDark : preset.sidebarForeground;

  html.classList.toggle('dark', isDark);
  html.style.setProperty('--primary', primary);
  html.style.setProperty('--primary-foreground', foreground);
  html.style.setProperty('--sidebar-primary', sidebarPrimary);
  html.style.setProperty('--sidebar-primary-foreground', sidebarPrimaryForeground);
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
