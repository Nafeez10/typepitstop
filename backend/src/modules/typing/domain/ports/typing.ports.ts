import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import type {
  PassageAttempt,
  TypingResult,
  UserStatsSummary,
} from '../entities/TypingResult';

export interface CreateTypingResultInput {
  id: string;
  userId: string;
  raceId: string | null;
  mode: TypingResult['mode'];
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
  wpmTimeline: TypingResult['wpmTimeline'];
  isPersonalBest: boolean;
}

export interface ITypingResultRepository {
  insert(input: CreateTypingResultInput, transaction?: TransactionContext): Promise<TypingResult>;
  listByUser(
    userId: string,
    options: { limit: number; offset: number; mode?: TypingResult['mode'] },
  ): Promise<{ results: TypingResult[]; totalCount: number }>;
}

export interface IStatsSummaryRepository {
  findOrCreateForUpdate(
    userId: string,
    transaction: TransactionContext,
  ): Promise<UserStatsSummary>;
  findByUserId(userId: string): Promise<UserStatsSummary | null>;
  save(summary: UserStatsSummary, transaction: TransactionContext): Promise<void>;
}

export interface IPassageAttemptStore {
  saveAttempt(token: string, attempt: PassageAttempt, ttlSeconds: number): Promise<void>;
  consumeAttempt(token: string): Promise<PassageAttempt | null>;
}

