import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Navbar from '@/components/layout/Navbar';
import { GlideSelect } from '@/components/ui/glide-select';
import { TYPING_THEMES } from '@/constants/themes';
import { AuthContext, type AuthContextValue } from '@/context/AuthContext/AuthContext';
import {
  PreferencesContext,
  type PreferencesContextValue,
} from '@/context/PreferencesContext/PreferencesContext';
import { DEFAULT_USER_PREFERENCES } from '@/types';

describe('GlideSelect component & Navbar theme switcher integration', () => {
  it('opens listbox on click, selects options, and emits onChange', () => {
    const handleChange = vi.fn();
    render(
      <GlideSelect
        ariaLabel="Mode picker"
        defaultValue="words"
        onChange={handleChange}
        options={[
          { value: 'time', label: 'Time', tag: 'sec' },
          { value: 'words', label: 'Words', tag: 'count' },
          { value: 'quote', label: 'Quote', tag: 'prose' },
        ]}
      />,
    );

    const trigger = screen.getByRole('combobox', { name: 'Mode picker' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('prose')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('option', { name: /Quote/i }));
    expect(handleChange).toHaveBeenCalledWith(
      'quote',
      expect.objectContaining({ value: 'quote', tag: 'prose' }),
    );
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('supports keyboard navigation, typeahead, and Escape dismissal', () => {
    const handleChange = vi.fn();
    render(
      <GlideSelect
        ariaLabel="Speed selector"
        defaultValue="slow"
        onChange={handleChange}
        options={['Off', 'Slow', 'Medium', 'Fast']}
      />,
    );

    const trigger = screen.getByRole('combobox', { name: 'Speed selector' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    // Typeahead jump to Fast and confirm with Enter
    fireEvent.keyDown(trigger, { key: 'f' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(handleChange).toHaveBeenCalledWith(
      'Fast',
      expect.objectContaining({ value: 'Fast', textValue: 'Fast' }),
    );

    // Reopen and close via Escape
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('dismisses on outside pointerdown and stays closed when disabled', () => {
    render(
      <div>
        <GlideSelect ariaLabel="Active selector" options={['Alpha', 'Beta']} />
        <GlideSelect ariaLabel="Disabled selector" disabled options={['Alpha', 'Beta']} />
        <button type="button">Outside button</button>
      </div>,
    );

    const disabledTrigger = screen.getByRole('combobox', { name: 'Disabled selector' });
    fireEvent.click(disabledTrigger);
    expect(disabledTrigger).toHaveAttribute('aria-expanded', 'false');

    const activeTrigger = screen.getByRole('combobox', { name: 'Active selector' });
    fireEvent.click(activeTrigger);
    expect(activeTrigger).toHaveAttribute('aria-expanded', 'true');

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Outside button' }));
    expect(activeTrigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('replaces native select in Navbar with GlideSelect theme picker', async () => {
    const setThemeIdMock = vi.fn();
    const guestAuthMock: AuthContextValue = {
      session: null,
      user: null,
      guest: null,
      playerKey: 'guest:nav-test',
      displayName: 'Guest-4200',
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(async () => undefined),
      logout: vi.fn(async () => undefined),
      refreshSession: vi.fn(async () => undefined),
      updateGuestDisplayName: vi.fn(async () => undefined),
    };

    const customTheme = {
      ...TYPING_THEMES[0]!,
      id: 'custom-night',
      label: 'Night Pit',
      accent: '#38bdf8',
      isCustom: true,
    };

    const preferencesMock: PreferencesContextValue = {
      themeId: TYPING_THEMES[0]!.id,
      theme: TYPING_THEMES[0]!,
      customThemes: [customTheme],
      allThemes: [...TYPING_THEMES, customTheme],
      raceIndicatorMode: 'words',
      trackPosition: 'top',
      caretStyle: 'line',
      preferences: DEFAULT_USER_PREFERENCES,
      isFocusDimmed: false,
      setThemeId: setThemeIdMock,
      setRaceIndicatorMode: vi.fn(),
      setTrackPosition: vi.fn(),
      setCaretStyle: vi.fn(),
      updatePreferences: vi.fn(),
      saveCustomTheme: vi.fn(async () => customTheme),
      deleteCustomTheme: vi.fn(async () => undefined),
      setTypingActive: vi.fn(),
      notifyTypingKeystroke: vi.fn(),
    };

    const { container } = render(
      <MemoryRouter>
        <AuthContext.Provider value={guestAuthMock}>
          <PreferencesContext.Provider value={preferencesMock}>
            <Navbar />
          </PreferencesContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(container.querySelector('select')).toBeNull();

    const themeCombobox = screen.getByRole('combobox', { name: 'Color theme' });
    fireEvent.click(themeCombobox);

    expect(screen.getByText('custom')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: /Night Pit/i }));

    await waitFor(() => {
      expect(setThemeIdMock).toHaveBeenCalledWith('custom-night');
    });
  });
});
