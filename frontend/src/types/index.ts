export type TypingMode = 'time' | 'words' | 'quote' | 'race';
export type RaceMode = 'words' | 'quote';
export type RaceIndicatorMode = 'words' | 'percentage';
export type TrackPosition = 'top' | 'bottom';
export type CaretStyle = 'line' | 'block' | 'underline';
export type SmoothCaretSpeed = 'off' | 'slow' | 'medium' | 'fast';
export type RoomStatus = 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED';

export interface UserTypingPreferences {
  showLiveWpm: boolean;
  showLiveAccuracy: boolean;
  smoothCaret: SmoothCaretSpeed;
  caretStyle: CaretStyle;
  focusDimming: boolean;
  raceTrackPosition: TrackPosition;
}

export const DEFAULT_USER_PREFERENCES: UserTypingPreferences = {
  showLiveWpm: false,
  showLiveAccuracy: false,
  smoothCaret: 'medium',
  caretStyle: 'line',
  focusDimming: true,
  raceTrackPosition: 'top',
};

export interface CustomThemePalette {
  bg: string;
  bgSubtle: string;
  text: string;
  subText: string;
  accent: string;
  accentText: string;
  error: string;
  border: string;
  logo: string;
  isDark: boolean;
}

export interface CustomThemeRecord {
  id: string;
  userId: string;
  name: string;
  palette: CustomThemePalette;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  preferredTheme: string;
  preferredIndicator: RaceIndicatorMode;
  preferences?: UserTypingPreferences;
  customThemes?: CustomThemeRecord[];
}

export interface GuestPlayerInfo {
  id: string;
  displayName: string;
}

export interface SessionIdentity {
  identityType: 'user' | 'guest';
  playerKey: string;
  user: AuthUser | null;
  guest: GuestPlayerInfo | null;
}

export interface WpmTimelinePoint {
  second: number;
  wpm: number;
  rawWpm: number;
  errors: number;
}

export interface TypingResultRecord {
  id: string;
  userId: string;
  raceId: string | null;
  mode: TypingMode;
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  charCorrect: number;
  charIncorrect: number;
  charExtra: number;
  charMissed: number;
  durationMs: number;
  wpmTimeline: WpmTimelinePoint[];
  isPersonalBest: boolean;
  createdAt: string;
}

export interface PersonalBestEntry {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  achievedAt: string;
}

export interface UserStatsSummary {
  userId: string;
  testsStarted: number;
  testsCompleted: number;
  racesPlayed: number;
  racesWon: number;
  totalTimeTypingMs: number;
  avgWpm: number;
  bestWpm: number;
  avgAccuracy: number;
  personalBests: Record<string, PersonalBestEntry>;
  updatedAt: string;
}

export interface RacePlayerState {
  playerKey: string;
  userId: string | null;
  guestSessionId: string | null;
  displayName: string;
  seatIndex: number;
  isReady: boolean;
  isHost: boolean;
  isConnected: boolean;
  wordIndex: number;
  charIndex: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
  progressPct: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  finished: boolean;
  finishedAtMs: number | null;
  elapsedMs: number | null;
}

export interface RankedRacePlayer extends RacePlayerState {
  rank: number;
}

export interface RaceRoomState {
  id: string;
  roomCode: string;
  mode: RaceMode;
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
  status: RoomStatus;
  hostPlayerKey: string;
  words: string[];
  expectedChars: number;
  players: RacePlayerState[];
  countdownStartedAtMs: number | null;
  startedAtMs: number | null;
  graceDeadlineMs: number | null;
  endedAtMs: number | null;
  version: number;
}

export interface RaceTickPlayerSnapshot {
  playerKey: string;
  displayName: string;
  seatIndex: number;
  wordIndex: number;
  charIndex: number;
  progressPct: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  finished: boolean;
}
