import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CustomThemeBuilder from '@/components/settings/CustomThemeBuilder';
import RaceIntroModal from '@/components/race/RaceIntroModal';
import RaceLobby from '@/components/race/RaceLobby';
import WpmTimelineChart from '@/components/stats/WpmTimelineChart';
import TypingArena from '@/components/typing/TypingArena';
import TypingLiveHud from '@/components/typing/TypingLiveHud';
import { TYPING_THEMES } from '@/constants/themes';
import { AuthContext, type AuthContextValue } from '@/context/AuthContext/AuthContext';
import { usePreferences } from '@/context/PreferencesContext';
import { PreferencesContext, type PreferencesContextValue } from '@/context/PreferencesContext/PreferencesContext';
import { PreferencesProvider } from '@/context/PreferencesContext/PreferencesProvider';
import { SocketContext, type SocketContextValue, type WsEventListener } from '@/context/SocketContext/SocketContext';
import { StorageKeys } from '@/enum/StorageKeys';
import RaceHubPage from '@/features/race/RaceHubPage';
import RaceRoomPage from '@/features/race/RaceRoomPage';
import { publishTypingClockSnapshot } from '@/hooks/useTypingClockStore';
import {
  computeContrastRatio,
  customThemeFormSchema,
  customThemeImportSchema,
  safeJsonParse,
} from '@/schemas/theme';
import { DEFAULT_USER_PREFERENCES, type UserTypingPreferences } from '@/types';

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
      smoothCaret: 'slow',
      caretStyle: 'line',
      focusDimming: true,
      raceTrackPosition: 'top',
      ...preferenceOverrides,
    },
    isFocusDimmed: false,
    setTypingActive: vi.fn(),
    notifyTypingKeystroke: vi.fn(),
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
        logo: '#ff5500',
      },
    });
    expect(invalidResult.success).toBe(false);

    const legacyImportedTheme = customThemeImportSchema.parse({
      name: 'Legacy Theme',
      palette: {
        bg: '#000000',
        bgSubtle: '#0b0b0d',
        text: '#e4e4e7',
        subText: '#787882',
        accent: '#ff5500',
        accentText: '#09090b',
        error: '#ca4754',
        border: '#1c1c21',
      },
    });
    expect(legacyImportedTheme.palette.logo).toBe('#ff5500');
  });

  it('shows low-contrast warning and submits valid custom theme palette including logo color', async () => {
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

    expect(screen.getByRole('button', { name: 'Copy JSON' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Paste JSON' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export JSON' })).not.toBeInTheDocument();

    const primaryTextInput = screen.getByLabelText('Primary / Typed') as HTMLInputElement;
    const logoInput = screen.getByLabelText('Logo') as HTMLInputElement;
    fireEvent.change(primaryTextInput, { target: { value: '#000000' } });
    fireEvent.change(logoInput, { target: { value: '#000000' } });

    await waitFor(() => {
      expect(
        screen.getByText('Primary text vs background contrast is below 4.5:1'),
      ).toBeInTheDocument();
      expect(screen.getByText('Logo vs background contrast is below 3.0:1')).toBeInTheDocument();
    });

    fireEvent.change(primaryTextInput, { target: { value: '#f4f4f5' } });
    fireEvent.change(logoInput, { target: { value: '#38bdf8' } });
    expect(screen.getByTestId('preview-brand-logo')).toHaveStyle({ color: '#38bdf8' });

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
        bgSubtle: '#0e1012',
        text: '#f4f4f5',
        subText: '#5e676e',
        accent: '#d1d1d1',
        accentText: '#09090b',
        error: '#ca4754',
        border: '#1a1d20',
        logo: '#38bdf8',
      },
    });
  });

  it('re-engages focus dimming after window blur and resumed keystrokes', () => {
    const guestAuthMock: AuthContextValue = {
      session: null,
      user: null,
      guest: null,
      playerKey: 'guest:test',
      displayName: 'Guest-1024',
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(async () => undefined),
      logout: vi.fn(async () => undefined),
      refreshSession: vi.fn(async () => undefined),
      updateGuestDisplayName: vi.fn(async () => undefined),
    };

    const FocusHarness = () => {
      const { isFocusDimmed, setTypingActive, notifyTypingKeystroke } = usePreferences();
      return (
        <div>
          <span data-testid="dim-status">{isFocusDimmed ? 'dimmed' : 'visible'}</span>
          <button type="button" onClick={() => setTypingActive(true)}>
            start-typing
          </button>
          <div data-typing-arena="true">
            <button type="button" onClick={notifyTypingKeystroke}>
              resume-keystroke
            </button>
          </div>
        </div>
      );
    };

    render(
      <AuthContext.Provider value={guestAuthMock}>
        <PreferencesProvider>
          <FocusHarness />
        </PreferencesProvider>
      </AuthContext.Provider>,
    );

    expect(screen.getByTestId('dim-status')).toHaveTextContent('visible');

    fireEvent.click(screen.getByRole('button', { name: 'start-typing' }));
    expect(screen.getByTestId('dim-status')).toHaveTextContent('dimmed');

    act(() => {
      window.dispatchEvent(new Event('blur'));
    });
    expect(screen.getByTestId('dim-status')).toHaveTextContent('visible');

    fireEvent.click(screen.getByRole('button', { name: 'resume-keystroke' }));
    expect(screen.getByTestId('dim-status')).toHaveTextContent('dimmed');

    act(() => {
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 10, clientY: 10 }));
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 50, clientY: 10 }));
    });
    expect(screen.getByTestId('dim-status')).toHaveTextContent('visible');

    fireEvent.click(screen.getByRole('button', { name: 'resume-keystroke' }));
    expect(screen.getByTestId('dim-status')).toHaveTextContent('dimmed');
  });

  it('renders dual-axis spline timeline chart with screenshot-matched default stealth theme', () => {
    const defaultTheme = TYPING_THEMES[0]!;
    expect(defaultTheme.id).toBe('stealth');
    expect(defaultTheme.bg).toBe('#000000');
    expect(defaultTheme.subText).toBe('#5e676e');
    expect(defaultTheme.accent).toBe('#d1d1d1');

    render(
      <WpmTimelineChart
        timeline={[
          { second: 1, wpm: 58, rawWpm: 62, errors: 0 },
          { second: 2, wpm: 72, rawWpm: 78, errors: 1 },
          { second: 3, wpm: 84, rawWpm: 86, errors: 0 },
        ]}
      />,
    );

    expect(screen.getByRole('img', { name: 'Words per minute over time chart' })).toBeInTheDocument();
    expect(screen.getByText('Words per Minute')).toBeInTheDocument();
    expect(screen.getByText('Errors')).toBeInTheDocument();
  });

  it('navigates cleanly from errored RaceRoomPage back to RaceHubPage without sending ROOM_LEAVE', async () => {
    const guestAuthMock: AuthContextValue = {
      session: null,
      user: null,
      guest: null,
      playerKey: 'guest:test',
      displayName: 'Guest-1024',
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(async () => undefined),
      logout: vi.fn(async () => undefined),
      refreshSession: vi.fn(async () => undefined),
      updateGuestDisplayName: vi.fn(async () => undefined),
    };

    const listeners = new Set<WsEventListener>();
    const sendCommandMock = vi.fn();
    const socketMock: SocketContextValue = {
      status: 'connected',
      ensureConnected: vi.fn(async () => undefined),
      sendCommand: sendCommandMock,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    };

    render(
      <MemoryRouter initialEntries={['/room/EXPIRE']}>
        <AuthContext.Provider value={guestAuthMock}>
          <PreferencesContext.Provider value={createPreferencesContextMock()}>
            <SocketContext.Provider value={socketMock}>
              <Routes>
                <Route path="/race" element={<RaceHubPage />} />
                <Route path="/room/:roomCode" element={<RaceRoomPage />} />
              </Routes>
            </SocketContext.Provider>
          </PreferencesContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(sendCommandMock).toHaveBeenCalledWith({ type: 'ROOM_JOIN', roomCode: 'EXPIRE' });
    });

    act(() => {
      for (const listener of listeners) {
        listener({
          type: 'WS_ERROR',
          code: 'ROOM_NOT_FOUND',
          message: 'Room expired or missing',
        });
      }
    });

    expect(screen.getByText('Room expired or missing')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back to Pit Race Hub/i }));

    await waitFor(() => {
      expect(screen.getByText('Pit Race Arena')).toBeInTheDocument();
    });

    expect(sendCommandMock).not.toHaveBeenCalledWith({
      type: 'ROOM_LEAVE',
      roomCode: 'EXPIRE',
    });
    expect(screen.getByText('Guest-1024')).toBeInTheDocument();
  });

  it('waits for auth session resolution before connecting WS on direct room URL paste', async () => {
    const ensureConnectedMock = vi.fn(async () => undefined);
    const sendCommandMock = vi.fn();
    const socketMock: SocketContextValue = {
      status: 'disconnected',
      ensureConnected: ensureConnectedMock,
      sendCommand: sendCommandMock,
      subscribe: () => () => undefined,
    };

    const loadingAuthMock: AuthContextValue = {
      session: null,
      user: null,
      guest: null,
      playerKey: null,
      displayName: 'Guest',
      isAuthenticated: false,
      isLoading: true,
      login: vi.fn(async () => undefined),
      logout: vi.fn(async () => undefined),
      refreshSession: vi.fn(async () => undefined),
      updateGuestDisplayName: vi.fn(async () => undefined),
    };

    const resolvedAuthMock: AuthContextValue = {
      ...loadingAuthMock,
      playerKey: 'guest:resolved-id',
      displayName: 'Guest-2048',
      isLoading: false,
    };

    const { rerender } = render(
      <MemoryRouter initialEntries={['/room/DIRECT']}>
        <AuthContext.Provider value={loadingAuthMock}>
          <PreferencesContext.Provider value={createPreferencesContextMock()}>
            <SocketContext.Provider value={socketMock}>
              <Routes>
                <Route path="/room/:roomCode" element={<RaceRoomPage />} />
              </Routes>
            </SocketContext.Provider>
          </PreferencesContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(ensureConnectedMock).not.toHaveBeenCalled();

    rerender(
      <MemoryRouter initialEntries={['/room/DIRECT']}>
        <AuthContext.Provider value={resolvedAuthMock}>
          <PreferencesContext.Provider value={createPreferencesContextMock()}>
            <SocketContext.Provider value={socketMock}>
              <Routes>
                <Route path="/room/:roomCode" element={<RaceRoomPage />} />
              </Routes>
            </SocketContext.Provider>
          </PreferencesContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(ensureConnectedMock).toHaveBeenCalledTimes(1);
      expect(sendCommandMock).toHaveBeenCalledWith({ type: 'ROOM_JOIN', roomCode: 'DIRECT' });
    });
  });

  it('renders RaceLobby P1-P4 starting grid timing tower without curved border-l-4', () => {
    const sampleRoom = {
      id: 'room-1',
      roomCode: 'GRID42',
      mode: 'words' as const,
      modeValue: 25,
      punctuation: false,
      numbers: false,
      status: 'WAITING' as const,
      hostPlayerKey: 'guest:host',
      words: [],
      expectedChars: 0,
      countdownStartedAtMs: null,
      startedAtMs: null,
      graceDeadlineMs: null,
      endedAtMs: null,
      version: 1,
      players: [
        {
          playerKey: 'guest:host',
          userId: null,
          guestSessionId: 'host',
          displayName: 'Guest-1111',
          seatIndex: 0,
          isReady: true,
          isHost: true,
          isConnected: true,
          wordIndex: 0,
          charIndex: 0,
          correctChars: 0,
          incorrectChars: 0,
          extraChars: 0,
          missedChars: 0,
          progressPct: 0,
          wpm: 0,
          rawWpm: 0,
          accuracy: 100,
          finished: false,
          finishedAtMs: null,
          elapsedMs: null,
        },
        {
          playerKey: 'user:racer2',
          userId: 'racer2',
          guestSessionId: null,
          displayName: 'ApexTypist',
          seatIndex: 1,
          isReady: false,
          isHost: false,
          isConnected: true,
          wordIndex: 0,
          charIndex: 0,
          correctChars: 0,
          incorrectChars: 0,
          extraChars: 0,
          missedChars: 0,
          progressPct: 0,
          wpm: 0,
          rawWpm: 0,
          accuracy: 100,
          finished: false,
          finishedAtMs: null,
          elapsedMs: null,
        },
      ],
    };

    const { container } = render(
      <RaceLobby
        room={sampleRoom}
        selfPlayerKey="guest:host"
        onToggleReady={vi.fn()}
        onStartRace={vi.fn()}
        onLeaveRoom={vi.fn()}
      />,
    );

    expect(screen.getByText('P1')).toBeInTheDocument();
    expect(screen.getByText('P2')).toBeInTheDocument();
    expect(screen.getByText('P3')).toBeInTheDocument();
    expect(screen.getByText('P4')).toBeInTheDocument();
    expect(screen.getByText('ROOM HOST')).toBeInTheDocument();
    expect(screen.getByText('NOT READY')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy Code' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy Invite Link' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Copy invite link for room slot P3' }),
    ).toBeInTheDocument();
    expect(container.querySelector('.border-l-4')).toBeNull();
    expect(container.querySelector('.border-dashed')).toBeNull();
  });

  it('defaults smoothCaret to slow, hides Solo english globe label, and shows RaceIntroModal once per session', () => {
    expect(DEFAULT_USER_PREFERENCES.smoothCaret).toBe('slow');

    if (typeof globalThis.ResizeObserver === 'undefined') {
      globalThis.ResizeObserver = class {
        public observe(): void {}
        public unobserve(): void {}
        public disconnect(): void {}
      };
    }

    window.sessionStorage.removeItem(StorageKeys.RACE_INTRO_SHOWN);
    const handleDismiss = vi.fn();

    render(
      <MemoryRouter initialEntries={['/']}>
        <PreferencesContext.Provider value={createPreferencesContextMock()}>
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <RaceIntroModal onDismiss={handleDismiss} />
                  <TypingArena
                    words={['fast', 'type']}
                    currentWordIndex={0}
                    currentInput=""
                    typedWords={[]}
                    status="idle"
                    onInputChange={vi.fn()}
                    onKeyDown={vi.fn()}
                    onCompositionStart={vi.fn()}
                    onCompositionEnd={vi.fn()}
                  />
                </>
              }
            />
            <Route path="/race" element={<div>Race Hub Target</div>} />
          </Routes>
        </PreferencesContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.queryByText('english')).not.toBeInTheDocument();
    expect(screen.getByText('Race your friends live.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'in-words' }));
    expect(screen.getByText('pitstop')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Stay in Solo' }));
    expect(window.sessionStorage.getItem(StorageKeys.RACE_INTRO_SHOWN)).toBe('true');
    expect(handleDismiss).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Race your friends live.')).not.toBeInTheDocument();

    // Mounting again in the same session does not reopen modal
    const { unmount } = render(
      <MemoryRouter initialEntries={['/']}>
        <RaceIntroModal />
      </MemoryRouter>,
    );
    expect(screen.queryByText('Race your friends live.')).not.toBeInTheDocument();
    unmount();

    // Clearing session key allows CTA navigation to /race
    window.sessionStorage.removeItem(StorageKeys.RACE_INTRO_SHOWN);
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<RaceIntroModal />} />
          <Route path="/race" element={<div>Race Hub Target</div>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /Try Pit Race/i }));
    expect(screen.getByText('Race Hub Target')).toBeInTheDocument();
    expect(window.sessionStorage.getItem(StorageKeys.RACE_INTRO_SHOWN)).toBe('true');
  });

  it('uses unified room terminology and clean border focus styles on RaceHubPage', () => {
    const guestAuthMock: AuthContextValue = {
      session: null,
      user: null,
      guest: null,
      playerKey: 'guest:test',
      displayName: 'Guest-8662',
      isAuthenticated: false,
      isLoading: false,
      login: vi.fn(async () => undefined),
      logout: vi.fn(async () => undefined),
      refreshSession: vi.fn(async () => undefined),
      updateGuestDisplayName: vi.fn(async () => undefined),
    };

    render(
      <MemoryRouter initialEntries={['/race']}>
        <AuthContext.Provider value={guestAuthMock}>
          <RaceHubPage />
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByText('01 // CREATE ROOM')).toBeInTheDocument();
    expect(screen.getByText('02 // JOIN ROOM')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create Room/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Join Room/i })).toBeInTheDocument();
    expect(screen.queryByText(/Join Grid/i)).not.toBeInTheDocument();

    const roomCodeInput = screen.getByLabelText(/Room Code/i);
    expect(roomCodeInput.className).toContain('focus-visible:outline-none');

    fireEvent.click(screen.getByRole('button', { name: 'Edit guest nickname' }));
    const guestInput = screen.getByLabelText('Guest Nickname');
    expect(guestInput.className).toContain('focus-visible:outline-none');
    expect(screen.getByRole('button', { name: 'Save guest nickname' })).toBeInTheDocument();
  });
});
