import type { IUnitOfWork } from '../../../shared/domain/IUnitOfWork';
import { logger } from '../../../shared/infrastructure/logger';
import { raceDurationHistogram } from '../../../shared/infrastructure/metrics';
import type { RecordRaceResultUseCase } from '../../typing/application/RecordRaceResultUseCase';
import type { RaceRoom } from '../domain/entities/RaceRoom';
import type {
  CompletedRacePersistPayload,
  IRacePersistRetryQueue,
  IRaceRepository,
  IRoomEventBus,
} from '../domain/ports/races.ports';
import { rankRacePlayers } from '../domain/rules/raceRanking';

export class FinalizeCompletedRaceHelper {
  constructor(
    private readonly roomEventBus: IRoomEventBus,
    private readonly raceRepository: IRaceRepository,
    private readonly recordRaceResultUseCase: RecordRaceResultUseCase,
    private readonly persistRetryQueue: IRacePersistRetryQueue,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  public async finalizeAndPersist(room: RaceRoom): Promise<void> {
    const rankings = rankRacePlayers(room.players);
    const winner = rankings[0] ?? null;
    const startedAtMs = room.startedAtMs ?? Date.now();
    const endedAtMs = room.endedAtMs ?? Date.now();

    const durationSeconds = Math.max(0, (endedAtMs - startedAtMs) / 1000);
    raceDurationHistogram.observe(durationSeconds);

    const payload: CompletedRacePersistPayload = {
      raceId: room.id,
      roomCode: room.roomCode,
      mode: room.mode,
      modeValue: room.modeValue,
      punctuation: room.punctuation,
      numbers: room.numbers,
      wordCount: room.words.length,
      startedAtIso: new Date(startedAtMs).toISOString(),
      endedAtIso: new Date(endedAtMs).toISOString(),
      winnerPlayerKey: winner?.playerKey ?? null,
      winnerWpm: winner?.wpm ?? 0,
      rankings,
    };

    await this.roomEventBus.publish(room.roomCode, {
      type: 'RACE_RESULTS',
      roomCode: room.roomCode,
      raceId: room.id,
      winnerPlayerKey: payload.winnerPlayerKey,
      winnerWpm: payload.winnerWpm,
      rankings,
    });

    try {
      await this.persistPayload(payload);
    } catch (error) {
      logger.error(
        { error, raceId: payload.raceId, roomCode: payload.roomCode },
        'Failed to persist completed race to Postgres; enqueueing retry',
      );
      await this.persistRetryQueue.enqueue(payload);
    }
  }

  public async persistPayload(payload: CompletedRacePersistPayload): Promise<void> {
    const fallbackDurationMs = Math.max(
      1,
      new Date(payload.endedAtIso).getTime() - new Date(payload.startedAtIso).getTime(),
    );

    await this.unitOfWork.run(async (transaction) => {
      await this.raceRepository.saveCompletedRace(payload, transaction);

      for (const participant of payload.rankings) {
        if (!participant.userId) {
          continue;
        }

        await this.recordRaceResultUseCase.execute(
          {
            userId: participant.userId,
            raceId: payload.raceId,
            modeValue: payload.modeValue,
            punctuation: payload.punctuation,
            numbers: payload.numbers,
            wpm: participant.wpm,
            rawWpm: participant.rawWpm,
            accuracy: participant.accuracy,
            charCorrect: participant.correctChars,
            charIncorrect: participant.incorrectChars,
            charExtra: participant.extraChars,
            charMissed: participant.missedChars,
            durationMs: participant.elapsedMs ?? fallbackDurationMs,
            didWin: participant.rank === 1,
          },
          transaction,
        );
      }
    });
  }
}

