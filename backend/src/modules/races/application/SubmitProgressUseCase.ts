import type { IRoomEventBus, IRoomStore, PlayerProgressUpdateInput } from '../domain/ports/races.ports';

export interface SubmitProgressInput {
  roomCode: string;
  playerKey: string;
  progress: PlayerProgressUpdateInput;
}

export class SubmitProgressUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly roomEventBus: IRoomEventBus,
  ) {}

  public async execute(input: SubmitProgressInput): Promise<void> {
    const normalizedCode = input.roomCode.trim().toUpperCase();
    const { room, serverNowMs, didTransitionToRacing } = await this.roomStore.updateProgress(
      normalizedCode,
      input.playerKey,
      input.progress,
    );

    if (didTransitionToRacing && room.startedAtMs !== null) {
      await this.roomEventBus.publish(room.roomCode, {
        type: 'RACE_STARTED',
        roomCode: room.roomCode,
        startedAtMs: room.startedAtMs,
      });
    }

    await this.roomEventBus.publish(room.roomCode, {
      type: 'RACE_TICK',
      roomCode: room.roomCode,
      serverNowMs,
      players: room.players.map((player) => ({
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
  }
}

