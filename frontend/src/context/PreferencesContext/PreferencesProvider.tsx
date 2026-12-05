import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { z } from 'zod';
import { AuthAPI } from '@/api/routes/AuthAPI';
import {
  DEFAULT_THEME_ID,
  getThemeById,
  TYPING_THEMES,
  type TypingThemePalette,
} from '@/constants/themes';
import { useAuth } from '@/context/AuthContext';
import { StorageKeys } from '@/enum/StorageKeys';
import {
  HEX_COLOR_REGEX,
  isDarkHexColor,
  safeJsonParse,
  storedCustomThemeSchema,
  storedSettingsSchema,
} from '@/schemas/theme';
import {
  DEFAULT_USER_PREFERENCES,
  type CaretStyle,
  type CustomThemeRecord,
  type RaceIndicatorMode,
  type TrackPosition,
  type UserTypingPreferences,
} from '@/types';
import {
  PreferencesContext,
  type PreferencesContextValue,
  type SaveCustomThemeInput,
} from './PreferencesContext';

interface Props {
  children: ReactNode;
}

const mapRecordToPalette = (record: CustomThemeRecord): TypingThemePalette => ({
  id: record.id,
  label: record.name,
  bg: record.palette.bg,
  bgSubtle: record.palette.bgSubtle,
  text: record.palette.text,
  subText: record.palette.subText,
  accent: record.palette.accent,
  accentText: record.palette.accentText,
  error: record.palette.error,
  border: record.palette.border,
  logo: record.palette.logo ?? record.palette.accent,
  isDark: record.palette.isDark,
  isCustom: true,
  guestOwned: false,
});

const readStoredSettings = (): UserTypingPreferences => {
  try {
    const raw = localStorage.getItem(StorageKeys.SETTINGS);
    if (!raw) {
      return DEFAULT_USER_PREFERENCES;
    }
    const parsed = storedSettingsSchema.safeParse(safeJsonParse(raw));
    return parsed.success ? parsed.data : DEFAULT_USER_PREFERENCES;
  } catch {
    return DEFAULT_USER_PREFERENCES;
  }
};

const readStoredCustomThemes = (): TypingThemePalette[] => {
  try {
    const raw = localStorage.getItem(StorageKeys.CUSTOM_THEMES);
    if (!raw) {
      return [];
    }
    const parsed = z.array(storedCustomThemeSchema).max(20).safeParse(safeJsonParse(raw, 32_768));
    if (!parsed.success) {
      return [];
    }
    return parsed.data.map((item) => ({
      ...item,
      isCustom: true,
    }));
  } catch {
    return [];
  }
};

const readStoredEnum = <TValue extends string>(key: StorageKeys, fallback: TValue): TValue => {
  const stored = localStorage.getItem(key);
  return (stored as TValue | null) ?? fallback;
};

export const PreferencesProvider = ({ children }: Props) => {
  const { user, isAuthenticated, refreshSession } = useAuth();

  const [themeId, setThemeIdState] = useState<string>(() =>
    readStoredEnum(StorageKeys.THEME, DEFAULT_THEME_ID),
  );
  const [raceIndicatorMode, setRaceIndicatorModeState] = useState<RaceIndicatorMode>(() =>
    readStoredEnum<RaceIndicatorMode>(StorageKeys.RACE_INDICATOR, 'percentage'),
  );
  const [preferences, setPreferencesState] = useState<UserTypingPreferences>(() =>
    readStoredSettings(),
  );
  const [guestCustomThemes, setGuestCustomThemes] = useState<TypingThemePalette[]>(() =>
    readStoredCustomThemes(),
  );
  const [serverCustomThemes, setServerCustomThemes] = useState<TypingThemePalette[]>([]);
  const [isTypingActive, setIsTypingActive] = useState(false);
  const [isDimSuppressed, setIsDimSuppressed] = useState(false);

  const anchorPointerRef = useRef<{ x: number; y: number } | null>(null);
  const pendingPatchRef = useRef<Partial<UserTypingPreferences> & {
    preferredTheme?: string;
    preferredIndicator?: RaceIndicatorMode;
  }>({});
  const patchTimerRef = useRef<number | null>(null);
  const syncedGuestThemesForUserRef = useRef<string | null>(null);

  // Hydrate inline from /session/me (no FOUC) and import guest drafts once on login
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setServerCustomThemes([]);
      syncedGuestThemesForUserRef.current = null;
      return;
    }

    const hydratedThemes = (user.customThemes ?? []).map(mapRecordToPalette);
    setServerCustomThemes(hydratedThemes);

    if (user.preferredTheme) {
      setThemeIdState(user.preferredTheme);
      localStorage.setItem(StorageKeys.THEME, user.preferredTheme);
    }
    if (user.preferredIndicator) {
      setRaceIndicatorModeState(user.preferredIndicator);
      localStorage.setItem(StorageKeys.RACE_INDICATOR, user.preferredIndicator);
    }
    if (user.preferences) {
      const parsed = storedSettingsSchema.safeParse(user.preferences);
      if (parsed.success) {
        setPreferencesState(parsed.data);
        localStorage.setItem(StorageKeys.SETTINGS, JSON.stringify(parsed.data));
      }
    }

    const guestDrafts = readStoredCustomThemes().filter((theme) => theme.guestOwned);
    if (guestDrafts.length > 0 && syncedGuestThemesForUserRef.current !== user.id) {
      syncedGuestThemesForUserRef.current = user.id;
      const existingNames = new Set(hydratedThemes.map((theme) => theme.label.toLowerCase()));
      const availableSlots = Math.max(0, 20 - hydratedThemes.length);
      const themesToImport = guestDrafts
        .filter((draft) => !existingNames.has(draft.label.toLowerCase()))
        .slice(0, availableSlots);

      if (themesToImport.length > 0) {
        void (async () => {
          for (const draft of themesToImport) {
            try {
              await AuthAPI.createTheme({
                name: draft.label,
                palette: {
                  bg: draft.bg,
                  bgSubtle: draft.bgSubtle,
                  text: draft.text,
                  subText: draft.subText,
                  accent: draft.accent,
                  accentText: draft.accentText,
                  error: draft.error,
                  border: draft.border,
                  logo: draft.logo,
                  isDark: draft.isDark,
                },
              });
            } catch {
              // Skip duplicate/conflicting drafts gracefully
            }
          }
          localStorage.removeItem(StorageKeys.CUSTOM_THEMES);
          setGuestCustomThemes([]);
          await refreshSession();
        })();
      } else {
        localStorage.removeItem(StorageKeys.CUSTOM_THEMES);
        setGuestCustomThemes([]);
      }
    }
  }, [isAuthenticated, refreshSession, user]);

  // Accessible focus dimming restoration on interaction, window blur, or external focus
  useEffect(() => {
    if (!isTypingActive || !preferences.focusDimming) {
      setIsDimSuppressed(false);
      anchorPointerRef.current = null;
      return;
    }

    const restoreVisibility = () => {
      setIsDimSuppressed(true);
    };

    const handleMouseMove = (event: MouseEvent) => {
      const anchor = anchorPointerRef.current;
      if (!anchor) {
        anchorPointerRef.current = { x: event.clientX, y: event.clientY };
        return;
      }
      const movedDistance = Math.hypot(event.clientX - anchor.x, event.clientY - anchor.y);
      if (movedDistance > 12) {
        anchorPointerRef.current = { x: event.clientX, y: event.clientY };
        restoreVisibility();
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[data-typing-arena="true"]')) {
        return;
      }
      restoreVisibility();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        restoreVisibility();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest('[data-typing-arena="true"]')) {
        return;
      }
      if (target && target.closest('header, nav, footer, button, a, select, input')) {
        restoreVisibility();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        restoreVisibility();
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('blur', restoreVisibility);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('blur', restoreVisibility);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [isTypingActive, preferences.focusDimming]);

  const setTypingActive = useCallback((active: boolean) => {
    setIsTypingActive(active);
    if (active) {
      anchorPointerRef.current = null;
      setIsDimSuppressed(false);
    }
  }, []);

  const notifyTypingKeystroke = useCallback(() => {
    anchorPointerRef.current = null;
    setIsDimSuppressed((currentlySuppressed) =>
      currentlySuppressed ? false : currentlySuppressed,
    );
  }, []);

  const customThemes = isAuthenticated ? serverCustomThemes : guestCustomThemes;
  const allThemes = useMemo(
    () => [...TYPING_THEMES, ...customThemes],
    [customThemes],
  );
  const theme = useMemo(
    () => getThemeById(themeId, customThemes),
    [themeId, customThemes],
  );

  // Strictly validate hex strings before applying CSS variables
  useEffect(() => {
    const tokens: Array<[string, string]> = [
      ['--tp-bg', theme.bg],
      ['--tp-bg-subtle', theme.bgSubtle],
      ['--tp-text', theme.text],
      ['--tp-subtext', theme.subText],
      ['--tp-accent', theme.accent],
      ['--tp-accent-text', theme.accentText],
      ['--tp-error', theme.error],
      ['--tp-border', theme.border],
      ['--tp-logo', theme.logo],
    ];
    const rootStyle = document.documentElement.style;
    for (const [cssVar, hexValue] of tokens) {
      if (HEX_COLOR_REGEX.test(hexValue)) {
        rootStyle.setProperty(cssVar, hexValue);
      }
    }
  }, [theme]);

  const flushServerPreferences = useCallback(() => {
    if (!isAuthenticated) {
      return;
    }
    if (patchTimerRef.current !== null) {
      window.clearTimeout(patchTimerRef.current);
    }

    patchTimerRef.current = window.setTimeout(() => {
      const pending = pendingPatchRef.current;
      pendingPatchRef.current = {};
      patchTimerRef.current = null;

      const { preferredTheme, preferredIndicator, ...prefFields } = pending;
      void AuthAPI.updatePreferences({
        ...(preferredTheme !== undefined ? { preferredTheme } : {}),
        ...(preferredIndicator !== undefined ? { preferredIndicator } : {}),
        ...(Object.keys(prefFields).length > 0 ? { preferences: prefFields } : {}),
      }).catch(() => undefined);
    }, 250);
  }, [isAuthenticated]);

  const setThemeId = useCallback(
    (nextThemeId: string) => {
      setThemeIdState(nextThemeId);
      localStorage.setItem(StorageKeys.THEME, nextThemeId);
      if (isAuthenticated) {
        pendingPatchRef.current.preferredTheme = nextThemeId;
        flushServerPreferences();
      }
    },
    [flushServerPreferences, isAuthenticated],
  );

  const setRaceIndicatorMode = useCallback(
    (nextMode: RaceIndicatorMode) => {
      setRaceIndicatorModeState(nextMode);
      localStorage.setItem(StorageKeys.RACE_INDICATOR, nextMode);
      if (isAuthenticated) {
        pendingPatchRef.current.preferredIndicator = nextMode;
        flushServerPreferences();
      }
    },
    [flushServerPreferences, isAuthenticated],
  );

  const updatePreferences = useCallback(
    (patch: Partial<UserTypingPreferences>) => {
      setPreferencesState((previous) => {
        const merged = { ...previous, ...patch };
        localStorage.setItem(StorageKeys.SETTINGS, JSON.stringify(merged));
        return merged;
      });
      if (isAuthenticated) {
        pendingPatchRef.current = { ...pendingPatchRef.current, ...patch };
        flushServerPreferences();
      }
    },
    [flushServerPreferences, isAuthenticated],
  );

  const setTrackPosition = useCallback(
    (position: TrackPosition) => updatePreferences({ raceTrackPosition: position }),
    [updatePreferences],
  );

  const setCaretStyle = useCallback(
    (style: CaretStyle) => updatePreferences({ caretStyle: style }),
    [updatePreferences],
  );

  const saveCustomTheme = useCallback(
    async (input: SaveCustomThemeInput): Promise<TypingThemePalette> => {
      const isDark = isDarkHexColor(input.palette.bg);
      const fullPalette = { ...input.palette, isDark };

      if (isAuthenticated) {
        const response = input.id
          ? await AuthAPI.updateTheme(input.id, { name: input.name, palette: fullPalette })
          : await AuthAPI.createTheme({ name: input.name, palette: fullPalette });

        const mapped = mapRecordToPalette(response.theme);
        setServerCustomThemes((previous) => {
          const exists = previous.some((item) => item.id === mapped.id);
          return exists
            ? previous.map((item) => (item.id === mapped.id ? mapped : item))
            : [...previous, mapped];
        });
        setThemeId(mapped.id);
        return mapped;
      }

      const nextTheme: TypingThemePalette = {
        id: input.id ?? `guest-theme-${Date.now()}`,
        label: input.name.trim(),
        ...fullPalette,
        isCustom: true,
        guestOwned: true,
      };

      setGuestCustomThemes((previous) => {
        const exists = previous.some((item) => item.id === nextTheme.id);
        const updated = exists
          ? previous.map((item) => (item.id === nextTheme.id ? nextTheme : item))
          : [...previous.slice(0, 19), nextTheme];
        localStorage.setItem(StorageKeys.CUSTOM_THEMES, JSON.stringify(updated));
        return updated;
      });
      setThemeId(nextTheme.id);
      return nextTheme;
    },
    [isAuthenticated, setThemeId],
  );

  const deleteCustomTheme = useCallback(
    async (targetThemeId: string): Promise<void> => {
      if (isAuthenticated) {
        const result = await AuthAPI.deleteTheme(targetThemeId);
        setServerCustomThemes((previous) => previous.filter((item) => item.id !== targetThemeId));
        if (result.resetPreferredThemeTo || themeId === targetThemeId) {
          setThemeIdState(result.resetPreferredThemeTo ?? DEFAULT_THEME_ID);
          localStorage.setItem(StorageKeys.THEME, result.resetPreferredThemeTo ?? DEFAULT_THEME_ID);
        }
        return;
      }

      setGuestCustomThemes((previous) => {
        const updated = previous.filter((item) => item.id !== targetThemeId);
        localStorage.setItem(StorageKeys.CUSTOM_THEMES, JSON.stringify(updated));
        return updated;
      });
      if (themeId === targetThemeId) {
        setThemeIdState(DEFAULT_THEME_ID);
        localStorage.setItem(StorageKeys.THEME, DEFAULT_THEME_ID);
      }
    },
    [isAuthenticated, themeId],
  );

  const isFocusDimmed = isTypingActive && preferences.focusDimming && !isDimSuppressed;

  const value = useMemo<PreferencesContextValue>(
    () => ({
      themeId,
      theme,
      customThemes,
      allThemes,
      raceIndicatorMode,
      trackPosition: preferences.raceTrackPosition,
      caretStyle: preferences.caretStyle,
      preferences,
      isFocusDimmed,
      setTypingActive,
      notifyTypingKeystroke,
      setThemeId,
      setRaceIndicatorMode,
      setTrackPosition,
      setCaretStyle,
      updatePreferences,
      saveCustomTheme,
      deleteCustomTheme,
    }),
    [
      themeId,
      theme,
      customThemes,
      allThemes,
      raceIndicatorMode,
      preferences,
      isFocusDimmed,
      setTypingActive,
      notifyTypingKeystroke,
      setThemeId,
      setRaceIndicatorMode,
      setTrackPosition,
      setCaretStyle,
      updatePreferences,
      saveCustomTheme,
      deleteCustomTheme,
    ],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
};
