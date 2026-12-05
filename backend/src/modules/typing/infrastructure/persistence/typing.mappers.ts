import type {
  TypingMode,
  TypingResult,
  UserStatsSummary,
} from '../../domain/entities/TypingResult';
import type { typingResults, userStatsSummary } from './typing.schema';

type TypingResultRow = typeof typingResults.$inferSelect;
type UserStatsSummaryRow = typeof userStatsSummary.$inferSelect;

export const mapTypingResultRowToDomain = (row: TypingResultRow): TypingResult => ({
  id: row.id,
  userId: row.userId,
  raceId: row.raceId,
  mode: row.mode as TypingMode,
  modeValue: row.modeValue,
  punctuation: row.punctuation,
  numbers: row.numbers,
  wpm: Number(row.wpm),
  rawWpm: Number(row.rawWpm),
  accuracy: Number(row.accuracy),
  consistency: Number(row.consistency),
  charCorrect: row.charCorrect,
  charIncorrect: row.charIncorrect,
  charExtra: row.charExtra,
  charMissed: row.charMissed,
  durationMs: row.durationMs,
  wpmTimeline: row.wpmTimeline,
  isPersonalBest: row.isPersonalBest,
  createdAt: row.createdAt,
});

export const mapStatsSummaryRowToDomain = (row: UserStatsSummaryRow): UserStatsSummary => ({
  userId: row.userId,
  testsStarted: row.testsStarted,
  testsCompleted: row.testsCompleted,
  racesPlayed: row.racesPlayed,
  racesWon: row.racesWon,
  totalTimeTypingMs: row.totalTimeTypingMs,
  avgWpm: Number(row.avgWpm),
  bestWpm: Number(row.bestWpm),
  avgAccuracy: Number(row.avgAccuracy),
  personalBests: row.personalBests,
  updatedAt: row.updatedAt,
});

