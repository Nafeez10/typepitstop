import type {
  PersonalBestsMap,
  WpmTimelinePoint,
} from '../../infrastructure/persistence/typing.schema';

export type TypingMode = 'time' | 'words' | 'quote' | 'race';

export interface TypingResult {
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
  createdAt: Date;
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
  personalBests: PersonalBestsMap;
  updatedAt: Date;
}

export interface PassageAttempt {
  attemptId: string;
  userId: string | null;
  mode: Exclude<TypingMode, 'race'>;
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
  wordCount: number;
  expectedChars: number;
  issuedAtMs: number;
}
