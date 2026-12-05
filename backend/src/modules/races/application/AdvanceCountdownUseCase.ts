import type { IRoomEventBus, IRoomStore } from '../domain/ports/races.ports';

export class AdvanceCountdownUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly roomEventBus: IRoomEventBus,
  ) {}

  public async execute(roomCode: string): Promise<void> {
    const normalizedCode = roomCode.trim().toUpperCase();
    const updatedRoom = await this.roomStore.advanceToRacing(normalizedCode);

    if (!updatedRoom || updatedRoom.startedAtMs === null) {
      return;
    }

    await this.roomEventBus.publish(updatedRoom.roomCode, {
      type: 'RACE_STARTED',
      roomCode: updatedRoom.roomCode,
      startedAtMs: updatedRoom.startedAtMs,
    });
  }
}

