import { AuthError, ValidationError } from '../../../shared/domain/AppError';
import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import type { TypingResult } from '../domain/entities/TypingResult';
import type {
  IPassageAttemptStore,
  IStatsSummaryRepository,
  ITypingResultRepository,
} from '../domain/ports/typing.ports';
import { validateSoloSubmission } from '../domain/rules/antiCheat';
import {
  buildPersonalBestModeKey,
  calculateConsistency,
  calculateWpmMetrics,
} from '../domain/rules/typingScoring';
import type { WpmTimelinePoint } from '../infrastructure/persistence/typing.schema';

export interface SubmitSoloResultInput {
  userId: string;
  passageToken: string;
  charCorrect: number;
  charIncorrect: number;
  charExtra: number;
  charMissed: number;
  durationMs: number;
  wpmTimeline: WpmTimelinePoint[];
}

const roundToTwoDecimals = (value: number): number => Math.round(value * 100) / 100;

export class SubmitSoloResultUseCase {
  constructor(
    private readonly typingResultRepository: ITypingResultRepository,
    private readonly statsSummaryRepository: IStatsSummaryRepository,
    private readonly passageAttemptStore: IPassageAttemptStore,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: SubmitSoloResultInput): Promise<TypingResult> {
    const attempt = await this.passageAttemptStore.consumeAttempt(input.passageToken);
    if (!attempt) {
      throw new ValidationError('Passage token is invalid, expired, or already used', {
        code: 'INVALID_PASSAGE_TOKEN',
      });
    }

    if (attempt.userId !== input.userId) {
      throw new AuthError('Passage token does not belong to the authenticated user', 'FORBIDDEN');
    }

    const metrics = calculateWpmMetrics({
      charCorrect: input.charCorrect,
      charIncorrect: input.charIncorrect,
      charExtra: input.charExtra,
      durationMs: input.durationMs,
    });
    const consistency = calculateConsistency(input.wpmTimeline);

    validateSoloSubmission({
      attempt,
      durationMs: input.durationMs,
      wpm: metrics.wpm,
      charCorrect: input.charCorrect,
      charIncorrect: input.charIncorrect,
      charExtra: input.charExtra,
      charMissed: input.charMissed,
      nowMs: this.clock.nowMs(),
    });

    const modeKey = buildPersonalBestModeKey(
      attempt.mode,
      attempt.modeValue,
      attempt.punctuation,
      attempt.numbers,
    );

    return this.unitOfWork.run(async (transaction) => {
      const summary = await this.statsSummaryRepository.findOrCreateForUpdate(
        input.userId,
        transaction,
      );

      const previousPersonalBest = summary.personalBests[modeKey];
      const isPersonalBest = !previousPersonalBest || metrics.wpm > previousPersonalBest.wpm;

      const insertedResult = await this.typingResultRepository.insert(
        {
          id: this.idGenerator.generateUuid(),
          userId: input.userId,
          raceId: null,
          mode: attempt.mode,
          modeValue: attempt.modeValue,
          punctuation: attempt.punctuation,
          numbers: attempt.numbers,
          wpm: metrics.wpm,
          rawWpm: metrics.rawWpm,
          accuracy: metrics.accuracy,
          consistency,
          charCorrect: input.charCorrect,
          charIncorrect: input.charIncorrect,
          charExtra: input.charExtra,
          charMissed: input.charMissed,
          durationMs: input.durationMs,
          wpmTimeline: input.wpmTimeline,
          isPersonalBest,
        },
        transaction,
      );

      const nextCompleted = summary.testsCompleted + 1;
      const nextAvgWpm = roundToTwoDecimals(
        (summary.avgWpm * summary.testsCompleted + metrics.wpm) / nextCompleted,
      );
      const nextAvgAccuracy = roundToTwoDecimals(
        (summary.avgAccuracy * summary.testsCompleted + metrics.accuracy) / nextCompleted,
      );

      const updatedPersonalBests = { ...summary.personalBests };
      if (isPersonalBest) {
        updatedPersonalBests[modeKey] = {
          wpm: metrics.wpm,
          rawWpm: metrics.rawWpm,
          accuracy: metrics.accuracy,
          consistency,
          achievedAt: this.clock.now().toISOString(),
        };
      }

      await this.statsSummaryRepository.save(
        {
          ...summary,
          testsStarted: summary.testsStarted + 1,
          testsCompleted: nextCompleted,
          totalTimeTypingMs: summary.totalTimeTypingMs + input.durationMs,
          avgWpm: nextAvgWpm,
          bestWpm: Math.max(summary.bestWpm, metrics.wpm),
          avgAccuracy: nextAvgAccuracy,
          personalBests: updatedPersonalBests,
          updatedAt: this.clock.now(),
        },
        transaction,
      );

      return insertedResult;
    });
  }
}
