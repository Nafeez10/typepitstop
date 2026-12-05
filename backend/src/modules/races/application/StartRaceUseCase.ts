import { RoomError } from '../../../shared/domain/AppError';
import type { GeneratePassageUseCase } from '../../typing/application/GeneratePassageUseCase';
import { RACE_COUNTDOWN_MS, type RaceRoom } from '../domain/entities/RaceRoom';
import type {
  IRaceTimerScheduler,
  IRoomEventBus,
  IRoomStore,
} from '../domain/ports/races.ports';

export interface StartRaceInput {
  roomCode: string;
  hostPlayerKey: string;
}

export class StartRaceUseCase {
  constructor(
    private readonly roomStore: IRoomStore,
    private readonly roomEventBus: IRoomEventBus,
    private readonly timerScheduler: IRaceTimerScheduler,
    private readonly generatePassageUseCase: GeneratePassageUseCase,
  ) {}

  public async execute(input: StartRaceInput): Promise<RaceRoom> {
    const normalizedCode = input.roomCode.trim().toUpperCase();
    const existingRoom = await this.roomStore.getRoom(normalizedCode);

    if (!existingRoom) {
      throw new RoomError('ROOM_NOT_FOUND', 'Race room was not found', 404);
    }

    if (existingRoom.hostPlayerKey !== input.hostPlayerKey) {
      throw new RoomError('NOT_HOST', 'Only the room host can start the race', 403);
    }

    if (existingRoom.players.length < 2) {
      throw new RoomError(
        'NOT_ENOUGH_PLAYERS',
        'At least 2 players are required to start a race',
        400,
      );
    }

    const nonHostUnready = existingRoom.players.some(
      (player) => !player.isHost && !player.isReady,
    );
    if (nonHostUnready) {
      throw new RoomError('PLAYERS_NOT_READY', 'All players must be ready before starting', 400);
    }

    const passage = await this.generatePassageUseCase.execute({
      userId: null,
      mode: existingRoom.mode,
      modeValue: existingRoom.modeValue,
      punctuation: existingRoom.punctuation,
      numbers: existingRoom.numbers,
    });

    const expectedChars = passage.words.join(' ').length;
    const { room, startAtEpochMs } = await this.roomStore.startCountdown({
      roomCode: normalizedCode,
      hostPlayerKey: input.hostPlayerKey,
      words: passage.words,
      expectedChars,
      countdownMs: RACE_COUNTDOWN_MS,
    });

    await this.roomEventBus.publish(room.roomCode, {
      type: 'RACE_COUNTDOWN',
      roomCode: room.roomCode,
      startAtEpochMs,
      words: room.words,
      mode: room.mode,
      modeValue: room.modeValue,
    });

    await this.timerScheduler.scheduleCountdown(room.id, room.roomCode, RACE_COUNTDOWN_MS);
    return room;
  }
}

