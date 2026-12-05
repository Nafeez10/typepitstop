import {
  resolveDatabaseExecutor,
  type AppDatabase,
} from '../../../../shared/db/DrizzleUnitOfWork';
import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import type { CompletedRacePersistPayload, IRaceRepository } from '../../domain/ports/races.ports';
import { raceParticipants, races } from './races.schema';

export class DrizzleRaceRepository implements IRaceRepository {
  constructor(private readonly database: AppDatabase) {}

  public async saveCompletedRace(
    payload: CompletedRacePersistPayload,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);

    await executor
      .insert(races)
      .values({
        id: payload.raceId,
        roomCode: payload.roomCode,
        mode: payload.mode,
        modeValue: payload.modeValue,
        wordCount: payload.wordCount,
        status: 'FINISHED',
        winnerPlayerKey: payload.winnerPlayerKey,
        winnerWpm: payload.winnerWpm.toFixed(2),
        startedAt: new Date(payload.startedAtIso),
        endedAt: new Date(payload.endedAtIso),
      })
      .onConflictDoNothing({ target: races.id });

    if (payload.rankings.length > 0) {
      await executor
        .insert(raceParticipants)
        .values(
          payload.rankings.map((participant) => ({
            raceId: payload.raceId,
            playerKey: participant.playerKey,
            userId: participant.userId,
            guestSessionId: participant.guestSessionId,
            displayName: participant.displayName,
            finalWpm: participant.wpm.toFixed(2),
            rawWpm: participant.rawWpm.toFixed(2),
            accuracy: participant.accuracy.toFixed(2),
            rank: participant.rank,
            progressPct: participant.progressPct.toFixed(2),
            finishedAt: participant.finishedAtMs ? new Date(participant.finishedAtMs) : null,
          })),
        )
        .onConflictDoNothing({
          target: [raceParticipants.raceId, raceParticipants.playerKey],
        });
    }
  }
}

