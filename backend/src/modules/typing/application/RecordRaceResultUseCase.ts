import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { IUnitOfWork, TransactionContext } from '../../../shared/domain/IUnitOfWork';
import type {
  IStatsSummaryRepository,
  ITypingResultRepository,
} from '../domain/ports/typing.ports';
import { buildPersonalBestModeKey } from '../domain/rules/typingScoring';

export interface RecordRaceResultInput {
  userId: string;
  raceId: string;
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  charCorrect: number;
  charIncorrect: number;
  charExtra: number;
  charMissed: number;
  durationMs: number;
  didWin: boolean;
}

const roundToTwoDecimals = (value: number): number => Math.round(value * 100) / 100;

export class RecordRaceResultUseCase {
  constructor(
    private readonly typingResultRepository: ITypingResultRepository,
    private readonly statsSummaryRepository: IStatsSummaryRepository,
    private readonly unitOfWork: IUnitOfWork,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(
    input: RecordRaceResultInput,
    outerTransaction?: TransactionContext,
  ): Promise<void> {
    const runInsideTransaction = async (transaction: TransactionContext): Promise<void> => {
      const summary = await this.statsSummaryRepository.findOrCreateForUpdate(
        input.userId,
        transaction,
      );

      const modeKey = buildPersonalBestModeKey(
        'race',
        input.modeValue,
        input.punctuation,
        input.numbers,
      );
      const previousPersonalBest = summary.personalBests[modeKey];
      const isPersonalBest = !previousPersonalBest || input.wpm > previousPersonalBest.wpm;

      await this.typingResultRepository.insert(
        {
          id: this.idGenerator.generateUuid(),
          userId: input.userId,
          raceId: input.raceId,
          mode: 'race',
          modeValue: input.modeValue,
          punctuation: input.punctuation,
          numbers: input.numbers,
          wpm: input.wpm,
          rawWpm: input.rawWpm,
          accuracy: input.accuracy,
          consistency: 100,
          charCorrect: input.charCorrect,
          charIncorrect: input.charIncorrect,
          charExtra: input.charExtra,
          charMissed: input.charMissed,
          durationMs: Math.max(input.durationMs, 1),
          wpmTimeline: [],
          isPersonalBest,
        },
        transaction,
      );

      const nextCompleted = summary.testsCompleted + 1;
      const nextAvgWpm = roundToTwoDecimals(
        (summary.avgWpm * summary.testsCompleted + input.wpm) / nextCompleted,
      );
      const nextAvgAccuracy = roundToTwoDecimals(
        (summary.avgAccuracy * summary.testsCompleted + input.accuracy) / nextCompleted,
      );

      const updatedPersonalBests = { ...summary.personalBests };
      if (isPersonalBest) {
        updatedPersonalBests[modeKey] = {
          wpm: input.wpm,
          rawWpm: input.rawWpm,
          accuracy: input.accuracy,
          consistency: 100,
          achievedAt: this.clock.now().toISOString(),
        };
      }

      await this.statsSummaryRepository.save(
        {
          ...summary,
          testsStarted: summary.testsStarted + 1,
          testsCompleted: nextCompleted,
          racesPlayed: summary.racesPlayed + 1,
          racesWon: summary.racesWon + (input.didWin ? 1 : 0),
          totalTimeTypingMs: summary.totalTimeTypingMs + Math.max(input.durationMs, 1),
          avgWpm: nextAvgWpm,
          bestWpm: Math.max(summary.bestWpm, input.wpm),
          avgAccuracy: nextAvgAccuracy,
          personalBests: updatedPersonalBests,
          updatedAt: this.clock.now(),
        },
        transaction,
      );
    };

    if (outerTransaction) {
      await runInsideTransaction(outerTransaction);
      return;
    }

    await this.unitOfWork.run(runInsideTransaction);
  }
}

