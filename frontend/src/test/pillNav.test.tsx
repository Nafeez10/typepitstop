import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import Navbar from '@/components/layout/Navbar';
import { PillNav } from '@/components/ui/pill-nav';
import { TYPING_THEMES } from '@/constants/themes';
import { AuthContext, type AuthContextValue } from '@/context/AuthContext/AuthContext';
import {
  PreferencesContext,
  type PreferencesContextValue,
} from '@/context/PreferencesContext/PreferencesContext';
import { DEFAULT_USER_PREFERENCES } from '@/types';

const createAuthMock = (): AuthContextValue => ({
  session: null,
  user: null,
  guest: null,
  playerKey: 'guest:pill-test',
  displayName: 'Guest-1010',
  isAuthenticated: false,
  isLoading: false,
  login: vi.fn(async () => undefined),
  logout: vi.fn(async () => undefined),
  refreshSession: vi.fn(async () => undefined),
  updateGuestDisplayName: vi.fn(async () => undefined),
});

const createPreferencesMock = (): PreferencesContextValue => ({
  themeId: TYPING_THEMES[0]!.id,
  theme: TYPING_THEMES[0]!,
  customThemes: [],
  allThemes: [...TYPING_THEMES],
  raceIndicatorMode: 'words',
  trackPosition: 'top',
  caretStyle: 'line',
  preferences: DEFAULT_USER_PREFERENCES,
  isFocusDimmed: false,
  setThemeId: vi.fn(),
  setRaceIndicatorMode: vi.fn(),
  setTrackPosition: vi.fn(),
  setCaretStyle: vi.fn(),
  updatePreferences: vi.fn(),
  saveCustomTheme: vi.fn(async () => TYPING_THEMES[0]!),
  deleteCustomTheme: vi.fn(async () => undefined),
  setTypingActive: vi.fn(),
  notifyTypingKeystroke: vi.fn(),
});

describe('PillNav component & Navbar integration', () => {
  it('binds TypePitStop theme CSS tokens and supports collapsed mobile menu toggle', () => {
    const onMenuToggle = vi.fn();
    const { container } = render(
      <PillNav
        theme="tp"
        collapse="always"
        intro={false}
        onMenuToggle={onMenuToggle}
        items={[
          { label: 'Solo', href: '/' },
          { label: 'Pit Race', href: '/race' },
        ]}
      />,
    );

    const nav = container.querySelector('nav');
    expect(nav).not.toBeNull();
    expect(nav?.style.getPropertyValue('--pn-pill')).toBe('var(--tp-accent)');
    expect(nav?.style.getPropertyValue('--pn-pill-ink')).toBe('var(--tp-accent-text)');
    expect(nav?.style.getPropertyValue('--pn-strong')).toBe('var(--tp-text)');

    const toggleButton = screen.getByRole('button', { name: 'Open menu' });
    fireEvent.click(toggleButton);
    expect(onMenuToggle).toHaveBeenCalledWith(true);
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('link', { name: 'Pit Race' })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('navigates between Solo, Pit Race, and Settings and syncs active route in Navbar', () => {
    render(
      <MemoryRouter initialEntries={['/room/PIT7X9']}>
        <AuthContext.Provider value={createAuthMock()}>
          <PreferencesContext.Provider value={createPreferencesMock()}>
            <Navbar />
            <Routes>
              <Route path="/" element={<div>Solo Screen</div>} />
              <Route path="/race" element={<div>Race Hub Screen</div>} />
              <Route path="/room/:roomCode" element={<div>Race Room Screen</div>} />
              <Route path="/settings" element={<div>Settings Screen</div>} />
            </Routes>
          </PreferencesContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    const primaryNav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(primaryNav.style.getPropertyValue('--pn-pill')).toBe('var(--tp-accent)');

    // Active room route marks Pit Race as current
    const pitRaceLink = screen.getByRole('link', { name: 'Pit Race Rooms' });
    expect(pitRaceLink).toHaveAttribute('aria-current', 'page');

    // Navigate to Settings via PillNav
    const settingsLink = screen.getByRole('link', { name: 'Settings and themes' });
    fireEvent.click(settingsLink);
    expect(screen.getByText('Settings Screen')).toBeInTheDocument();
    expect(settingsLink).toHaveAttribute('aria-current', 'page');

    // Navigate back to Solo via PillNav
    const soloLink = screen.getByRole('link', { name: 'Solo Practice' });
    fireEvent.click(soloLink);
    expect(screen.getByText('Solo Screen')).toBeInTheDocument();
    expect(soloLink).toHaveAttribute('aria-current', 'page');
  });
});
