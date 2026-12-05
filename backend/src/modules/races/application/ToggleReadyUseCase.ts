import type { RaceRoom } from '../domain/entities/RaceRoom';
import type { IRoomEventBus, IRoomStore } from '../domain/ports/races.ports';

export interface ToggleReadyInput {
  roomCode: string;
  playerKey: string;
  isReady: boolean;
}

export class ToggleReadyUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly roomEventBus: IRoomEventBus,
  ) {}

  public async execute(input: ToggleReadyInput): Promise<RaceRoom> {
    const normalizedCode = input.roomCode.trim().toUpperCase();
    const updatedRoom = await this.roomStore.setPlayerReady(
      normalizedCode,
      input.playerKey,
      input.isReady,
    );

    await this.roomEventBus.publish(updatedRoom.roomCode, {
      type: 'ROOM_SNAPSHOT',
      roomCode: updatedRoom.roomCode,
      room: {
        ...updatedRoom,
        words: [],
      },
    });

    return updatedRoom;
  }
}

