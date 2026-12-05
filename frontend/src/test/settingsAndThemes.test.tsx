import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CustomThemeBuilder from '@/components/settings/CustomThemeBuilder';
import TypingLiveHud from '@/components/typing/TypingLiveHud';
import { TYPING_THEMES } from '@/constants/themes';
import { PreferencesContext, type PreferencesContextValue } from '@/context/PreferencesContext/PreferencesContext';
import { publishTypingClockSnapshot } from '@/hooks/useTypingClockStore';
import {
  computeContrastRatio,
  customThemeFormSchema,
  safeJsonParse,
} from '@/schemas/theme';
import type { UserTypingPreferences } from '@/types';

const createPreferencesContextMock = (
  preferenceOverrides: Partial<UserTypingPreferences> = {},
): PreferencesContextValue => {
  const stealthTheme = TYPING_THEMES[0]!;
  return {
    themeId: stealthTheme.id,
    theme: stealthTheme,
    customThemes: [],
    allThemes: [...TYPING_THEMES],
    raceIndicatorMode: 'words',
    trackPosition: 'top',
    caretStyle: 'line',
    preferences: {
      showLiveWpm: false,
      showLiveAccuracy: false,
      smoothCaret: 'medium',
      caretStyle: 'line',
      focusDimming: true,
      raceTrackPosition: 'top',
      ...preferenceOverrides,
    },
    isFocusDimmed: false,
    setTypingActive: vi.fn(),
    setThemeId: vi.fn(),
    setRaceIndicatorMode: vi.fn(),
    setTrackPosition: vi.fn(),
    setCaretStyle: vi.fn(),
    updatePreferences: vi.fn(),
    saveCustomTheme: vi.fn(async () => stealthTheme),
    deleteCustomTheme: vi.fn(async () => undefined),
  };
};

describe('Live typing HUD, theme security validation & custom theme builder', () => {
  it('hides live WPM by default and displays it when showLiveWpm is enabled', () => {
    publishTypingClockSnapshot({
      status: 'running',
      mode: 'words',
      wordIndex: 5,
      totalWords: 25,
      wpm: 94,
      accuracy: 98,
      remainingSeconds: null,
    });

    const { rerender } = render(
      <PreferencesContext.Provider value={createPreferencesContextMock({ showLiveWpm: false })}>
        <TypingLiveHud />
      </PreferencesContext.Provider>,
    );

    expect(screen.getByText('5/25')).toBeInTheDocument();
    expect(screen.queryByText(/wpm/i)).not.toBeInTheDocument();

    rerender(
      <PreferencesContext.Provider value={createPreferencesContextMock({ showLiveWpm: true })}>
        <TypingLiveHud />
      </PreferencesContext.Provider>,
    );

    expect(screen.getByText('94')).toBeInTheDocument();
    expect(screen.getByText(/wpm/i)).toBeInTheDocument();
  });

  it('strips prototype-pollution keys and validates theme hex formats & contrast ratios', () => {
    const parsedPayload = safeJsonParse(
      '{"bg":"#000000","__proto__":{"polluted":true},"constructor":{"bad":1}}',
    ) as Record<string, unknown>;

    expect(parsedPayload.bg).toBe('#000000');
    expect(Object.prototype.hasOwnProperty.call(parsedPayload, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(parsedPayload, 'constructor')).toBe(false);
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();

    expect(computeContrastRatio('#000000', '#ffffff')).toBeGreaterThan(20);
    expect(computeContrastRatio('#111111', '#111111')).toBe(1);

    const invalidResult = customThemeFormSchema.safeParse({
      name: 'Invalid Palette',
      palette: {
        bg: 'rgb(0,0,0)',
        bgSubtle: '#0b0b0d',
        text: '#e4e4e7',
        subText: '#787882',
        accent: '#ff5500',
        accentText: '#09090b',
        error: '#ca4754',
        border: '#1c1c21',
      },
    });
    expect(invalidResult.success).toBe(false);
  });

  it('shows low-contrast warning and submits valid custom theme palette', async () => {
    const handleSaveTheme = vi.fn(async () => undefined);
    const stealthTheme = TYPING_THEMES[0]!;

    render(
      <CustomThemeBuilder
        baseTheme={stealthTheme}
        editingTheme={null}
        onSaveTheme={handleSaveTheme}
        onCancelEdit={vi.fn()}
      />,
    );

    const primaryTextInput = screen.getByLabelText('Primary / Typed') as HTMLInputElement;
    fireEvent.change(primaryTextInput, { target: { value: '#000000' } });

    await waitFor(() => {
      expect(
        screen.getByText('Primary text vs background contrast is below 4.5:1'),
      ).toBeInTheDocument();
    });

    fireEvent.change(primaryTextInput, { target: { value: '#f4f4f5' } });
    fireEvent.change(screen.getByLabelText(/Theme Name/i), {
      target: { value: 'Midnight Orange' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save & Apply Theme/i }));

    await waitFor(() => {
      expect(handleSaveTheme).toHaveBeenCalledTimes(1);
    });

    expect(handleSaveTheme).toHaveBeenCalledWith({
      id: undefined,
      name: 'Midnight Orange',
      palette: {
        bg: '#000000',
        bgSubtle: '#0b0b0d',
        text: '#f4f4f5',
        subText: '#787882',
        accent: '#ff5500',
        accentText: '#09090b',
        error: '#ca4754',
        border: '#1c1c21',
      },
    });
  });
});
