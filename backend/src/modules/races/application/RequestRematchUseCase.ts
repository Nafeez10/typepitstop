import type { RaceRoom } from '../domain/entities/RaceRoom';
import type { IRoomEventBus, IRoomStore } from '../domain/ports/races.ports';

export interface RequestRematchInput {
  roomCode: string;
  hostPlayerKey: string;
}

export class RequestRematchUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly roomEventBus: IRoomEventBus,
  ) {}

  public async execute(input: RequestRematchInput): Promise<RaceRoom> {
    const normalizedCode = input.roomCode.trim().toUpperCase();
    const resetRoom = await this.roomStore.resetToLobby(normalizedCode, input.hostPlayerKey);

    await this.roomEventBus.publish(resetRoom.roomCode, {
      type: 'ROOM_SNAPSHOT',
      roomCode: resetRoom.roomCode,
      room: {
        ...resetRoom,
        words: [],
      },
    });

    return resetRoom;
  }
}

