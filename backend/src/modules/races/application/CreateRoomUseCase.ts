import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { PlayerIdentity } from '../../auth/index';
import type { RaceMode, RacePlayer, RaceRoom } from '../domain/entities/RaceRoom';
import type { IRoomStore } from '../domain/ports/races.ports';

export interface CreateRoomInput {
  identity: PlayerIdentity;
  mode: RaceMode;
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
}

export const buildInitialPlayer = (
  identity: PlayerIdentity,
  seatIndex: number,
  isHost: boolean,
): RacePlayer => ({
  playerKey: identity.playerKey,
  userId: identity.kind === 'user' ? identity.userId : null,
  guestSessionId: identity.kind === 'guest' ? identity.guestSessionId : null,
  displayName: identity.displayName,
  seatIndex,
  isReady: isHost,
  isHost,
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

export class CreateRoomUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(input: CreateRoomInput): Promise<RaceRoom> {
    const roomId = this.idGenerator.generateUuid();
    const roomCode = this.idGenerator.generateRoomCode();
    const hostPlayer = buildInitialPlayer(input.identity, 0, true);

    const room: RaceRoom = {
      id: roomId,
      roomCode,
      mode: input.mode,
      modeValue: input.modeValue,
      punctuation: input.punctuation,
      numbers: input.numbers,
      status: 'WAITING',
      hostPlayerKey: hostPlayer.playerKey,
      words: [],
      expectedChars: 0,
      players: [hostPlayer],
      countdownStartedAtMs: null,
      startedAtMs: null,
      graceDeadlineMs: null,
      endedAtMs: null,
      version: 1,
    };

    return this.roomStore.createRoom(room);
  }
}

