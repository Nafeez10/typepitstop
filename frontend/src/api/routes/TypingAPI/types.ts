import type { TypingMode, TypingResultRecord, UserStatsSummary, WpmTimelinePoint } from '@/types';

export interface PassageQueryParams {
  mode: 'time' | 'words' | 'quote';
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
}

export interface PassageResponse {
  passageToken: string | null;
  words: string[];
  mode: 'time' | 'words' | 'quote';
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
}

export interface SubmitSoloResultPayload {
  passageToken: string;
  charCorrect: number;
  charIncorrect: number;
  charExtra: number;
  charMissed: number;
  durationMs: number;
  wpmTimeline: WpmTimelinePoint[];
}

export interface UserStatsResponse {
  stats: UserStatsSummary;
}

export interface TestHistoryQueryParams {
  limit?: number;
  offset?: number;
  mode?: TypingMode;
}

export interface TestHistoryResponse {
  results: TypingResultRecord[];
  totalCount: number;
}

