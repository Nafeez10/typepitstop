export const MAX_RACE_PLAYERS = 4;
export const RACE_COUNTDOWN_MS = 3_000;
export const RACE_GRACE_PERIOD_MS = 30_000;

export type RoomStatus = 'WAITING' | 'COUNTDOWN' | 'RACING' | 'FINISHED';
export type RaceMode = 'words' | 'quote';

export interface RacePlayer {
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

export interface RaceRoom {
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
  players: RacePlayer[];
  countdownStartedAtMs: number | null;
  startedAtMs: number | null;
  graceDeadlineMs: number | null;
  endedAtMs: number | null;
  version: number;
}

