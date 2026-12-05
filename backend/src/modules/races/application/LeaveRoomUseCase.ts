import type { IRoomEventBus, IRoomStore } from '../domain/ports/races.ports';

export interface LeaveRoomInput {
  roomCode: string;
  playerKey: string;
}

export class LeaveRoomUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly roomEventBus: IRoomEventBus,
  ) {}

  public async execute(input: LeaveRoomInput): Promise<void> {
    const normalizedCode = input.roomCode.trim().toUpperCase();
    const { room } = await this.roomStore.leaveRoom(normalizedCode, input.playerKey);

    if (room) {
      await this.roomEventBus.publish(room.roomCode, {
        type: 'ROOM_SNAPSHOT',
        roomCode: room.roomCode,
        room: {
          ...room,
          words: room.status === 'WAITING' ? [] : room.words,
        },
      });
    }
  }
}

