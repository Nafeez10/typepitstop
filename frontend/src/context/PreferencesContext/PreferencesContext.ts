import { createContext } from 'react';
import type { TypingThemePalette } from '@/constants/themes';
import type {
  CaretStyle,
  CustomThemePalette,
  RaceIndicatorMode,
  SmoothCaretSpeed,
  TrackPosition,
  UserTypingPreferences,
} from '@/types';

export interface SaveCustomThemeInput {
  id?: string;
  name: string;
  palette: Omit<CustomThemePalette, 'isDark'>;
}

export interface PreferencesContextValue {
  themeId: string;
  theme: TypingThemePalette;
  customThemes: TypingThemePalette[];
  allThemes: TypingThemePalette[];
  raceIndicatorMode: RaceIndicatorMode;
  trackPosition: TrackPosition;
  caretStyle: CaretStyle;
  preferences: UserTypingPreferences;
  isFocusDimmed: boolean;
  setTypingActive: (active: boolean) => void;
  notifyTypingKeystroke: () => void;
  setThemeId: (themeId: string) => void;
  setRaceIndicatorMode: (mode: RaceIndicatorMode) => void;
  setTrackPosition: (position: TrackPosition) => void;
  setCaretStyle: (style: CaretStyle) => void;
  updatePreferences: (patch: Partial<UserTypingPreferences>) => void;
  saveCustomTheme: (input: SaveCustomThemeInput) => Promise<TypingThemePalette>;
  deleteCustomTheme: (themeId: string) => Promise<void>;
}

export const PreferencesContext = createContext<PreferencesContextValue | null>(null);
