import { RACE_GRACE_PERIOD_MS } from '../domain/entities/RaceRoom';
import type {
  IRaceTimerScheduler,
  IRoomEventBus,
  IRoomStore,
  PlayerProgressUpdateInput,
} from '../domain/ports/races.ports';
import type { FinalizeCompletedRaceHelper } from './FinalizeCompletedRaceHelper';

export interface FinishRaceInput {
  roomCode: string;
  playerKey: string;
  progress: PlayerProgressUpdateInput;
}

export class FinishRaceUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly roomEventBus: IRoomEventBus,
    private readonly timerScheduler: IRaceTimerScheduler,
    private readonly finalizeHelper: FinalizeCompletedRaceHelper,
  ) {}

  public async execute(input: FinishRaceInput): Promise<void> {
    const normalizedCode = input.roomCode.trim().toUpperCase();
    const result = await this.roomStore.markPlayerFinished({
      roomCode: normalizedCode,
      playerKey: input.playerKey,
      progress: input.progress,
      gracePeriodMs: RACE_GRACE_PERIOD_MS,
    });

    await this.roomEventBus.publish(result.room.roomCode, {
      type: 'RACE_TICK',
      roomCode: result.room.roomCode,
      serverNowMs: result.serverNowMs,
      players: result.room.players.map((player) => ({
        playerKey: player.playerKey,
        displayName: player.displayName,
        seatIndex: player.seatIndex,
        wordIndex: player.wordIndex,
        charIndex: player.charIndex,
        progressPct: player.progressPct,
        wpm: player.wpm,
        rawWpm: player.rawWpm,
        accuracy: player.accuracy,
        finished: player.finished,
      })),
    });

    if (result.shouldScheduleGraceTimer) {
      await this.timerScheduler.scheduleGraceTimeout(
        result.room.id,
        result.room.roomCode,
        RACE_GRACE_PERIOD_MS,
      );
    }

    if (result.isFinalizationWinner) {
      await this.finalizeHelper.finalizeAndPersist(result.room);
    }
  }
}

