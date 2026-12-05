export interface TypingThemePalette {
  id: string;
  label: string;
  bg: string;
  bgSubtle: string;
  text: string;
  subText: string;
  accent: string;
  accentText: string;
  error: string;
  border: string;
  isDark: boolean;
  isCustom?: boolean;
  guestOwned?: boolean;
}

export const TYPING_THEMES: readonly TypingThemePalette[] = [
  {
    id: 'stealth',
    label: 'Stealth',
    bg: '#000000',
    bgSubtle: '#0b0b0d',
    text: '#e4e4e7',
    subText: '#787882',
    accent: '#ff5500',
    accentText: '#09090b',
    error: '#ca4754',
    border: '#1c1c21',
    isDark: true,
  },
  {
    id: 'serika-dark',
    label: 'Serika Dark',
    bg: '#323437',
    bgSubtle: '#2c2e31',
    text: '#d1d0c5',
    subText: '#646669',
    accent: '#e2b714',
    accentText: '#1e1f22',
    error: '#ca4754',
    border: '#3e4044',
    isDark: true,
  },
  {
    id: 'dracula',
    label: 'Dracula',
    bg: '#282a36',
    bgSubtle: '#21222c',
    text: '#f8f8f2',
    subText: '#6272a4',
    accent: '#bd93f9',
    accentText: '#1b1c24',
    error: '#ff5555',
    border: '#3b3e52',
    isDark: true,
  },
  {
    id: 'nord',
    label: 'Nord',
    bg: '#242933',
    bgSubtle: '#1d222a',
    text: '#d8dee9',
    subText: '#616e88',
    accent: '#88c0d0',
    accentText: '#1b2028',
    error: '#bf616a',
    border: '#333a47',
    isDark: true,
  },
  {
    id: 'carbon',
    label: 'Carbon',
    bg: '#18181b',
    bgSubtle: '#111114',
    text: '#f4f4f5',
    subText: '#71717a',
    accent: '#f97316',
    accentText: '#111114',
    error: '#ef4444',
    border: '#27272a',
    isDark: true,
  },
  {
    id: 'paper',
    label: 'Paper Light',
    bg: '#f5f2eb',
    bgSubtle: '#ebe6dc',
    text: '#2c2a29',
    subText: '#756f66',
    accent: '#d97706',
    accentText: '#ffffff',
    error: '#dc2626',
    border: '#dcd5c7',
    isDark: false,
  },
];

export const DEFAULT_THEME_ID = 'stealth';

export const getThemeById = (
  themeId: string,
  customThemes: readonly TypingThemePalette[] = [],
): TypingThemePalette =>
  customThemes.find((theme) => theme.id === themeId) ??
  TYPING_THEMES.find((theme) => theme.id === themeId) ??
  TYPING_THEMES[0]!;
