/** 主题预设数据，不读写 DOM 或存储，可在服务端和无头界面中引用。 */

export type ResolvedThemeMode = 'light' | 'dark';

export type ThemePreset = 'neutral' | 'blue' | 'red' | 'yellow';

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

/** 预设在指定明暗下对应的主色变量 */
export function getPresetVars(preset: string, mode: ResolvedThemeMode): Record<string, string> {
  const meta = PRESETS.find(p => p.id === preset) ?? PRESETS[0]!;
  const dark = mode === 'dark';
  return {
    '--primary': dark ? meta.colorDark : meta.color,
    '--primary-foreground': dark ? meta.foregroundDark : meta.foreground,
    '--sidebar-primary': dark ? meta.sidebarColorDark : meta.sidebarColor,
    '--sidebar-primary-foreground': dark ? meta.sidebarForegroundDark : meta.sidebarForeground,
  };
}
