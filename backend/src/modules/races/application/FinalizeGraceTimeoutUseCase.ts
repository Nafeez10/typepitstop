import type { IRoomStore } from '../domain/ports/races.ports';
import type { FinalizeCompletedRaceHelper } from './FinalizeCompletedRaceHelper';

export class FinalizeGraceTimeoutUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly finalizeHelper: FinalizeCompletedRaceHelper,
  ) {}

  public async execute(roomCode: string): Promise<void> {
    const normalizedCode = roomCode.trim().toUpperCase();
    const result = await this.roomStore.finalizeIfGraceElapsed(normalizedCode);

    if (result.isFinalizationWinner && result.room) {
      await this.finalizeHelper.finalizeAndPersist(result.room);
    }
  }
}

