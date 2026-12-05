import type { PlayerIdentity } from '../../auth/index';
import type { RaceRoom } from '../domain/entities/RaceRoom';
import type { IRoomEventBus, IRoomStore } from '../domain/ports/races.ports';
import { buildInitialPlayer } from './CreateRoomUseCase';

export interface JoinRoomInput {
  roomCode: string;
  identity: PlayerIdentity;
}

export class JoinRoomUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly roomEventBus: IRoomEventBus,
  ) {}

  public async execute(input: JoinRoomInput): Promise<RaceRoom> {
    const normalizedCode = input.roomCode.trim().toUpperCase();
    const candidatePlayer = buildInitialPlayer(input.identity, 0, false);

    const { room } = await this.roomStore.joinRoom(normalizedCode, {
      playerKey: candidatePlayer.playerKey,
      userId: candidatePlayer.userId,
      guestSessionId: candidatePlayer.guestSessionId,
      displayName: candidatePlayer.displayName,
      isReady: false,
      isConnected: true,
      wordIndex: 0,
      charIndex: 0,
      correctChars: 0,
      incorrectChars: 0,
      extraChars: 0,
      missedChars: 0,
      progressPct: 0,
      wpm: 0,
      rawWpm: 0,
      accuracy: 100,
      finished: false,
      finishedAtMs: null,
      elapsedMs: null,
    });

    await this.roomEventBus.publish(room.roomCode, {
      type: 'ROOM_SNAPSHOT',
      roomCode: room.roomCode,
      room: {
        ...room,
        words: room.status === 'WAITING' ? [] : room.words,
      },
    });

    return room;
  }
}

