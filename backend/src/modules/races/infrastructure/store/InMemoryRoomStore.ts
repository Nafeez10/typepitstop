import { RoomError } from '../../../../shared/domain/AppError';
import type { IClock } from '../../../../shared/domain/IClock';
import { calculateWpmMetrics } from '../../../typing/index';
import { MAX_RACE_PLAYERS, type RacePlayer, type RaceRoom } from '../../domain/entities/RaceRoom';
import type {
  FinishMutationResult,
  GraceFinalizeResult,
  IRoomStore,
  JoinRoomResult,
  LeaveRoomResult,
  PlayerProgressUpdateInput,
  ProgressMutationResult,
  StartCountdownResult,
} from '../../domain/ports/races.ports';
import { validateRaceProgressInput } from '../../domain/rules/raceAntiCheat';

const cloneRoom = (room: RaceRoom): RaceRoom => structuredClone(room);

const roundToTwoDecimals = (value: number): number => Math.round(value * 100) / 100;

export class InMemoryRoomStore implements IRoomStore {
  private readonly rooms = new Map<string, RaceRoom>();
  private readonly roomLocks = new Map<string, Promise<unknown>>();

  constructor(private readonly clock: IClock) {}

  private async withRoomLock<TResult>(
    roomCode: string,
    operation: () => Promise<TResult> | TResult,
  ): Promise<TResult> {
    const previousLock = this.roomLocks.get(roomCode) ?? Promise.resolve();
    const nextOperation = previousLock.catch(() => undefined).then(() => operation());
    this.roomLocks.set(roomCode, nextOperation);

    try {
      return await nextOperation;
    } finally {
      if (this.roomLocks.get(roomCode) === nextOperation) {
        this.roomLocks.delete(roomCode);
      }
    }
  }

  public async createRoom(room: RaceRoom): Promise<RaceRoom> {
    return this.withRoomLock(room.roomCode, () => {
      if (this.rooms.has(room.roomCode)) {
        throw new RoomError('ROOM_ALREADY_EXISTS', 'Room code collision, please try again', 409);
      }
      const cloned = cloneRoom(room);
      this.rooms.set(room.roomCode, cloned);
      return cloneRoom(cloned);
    });
  }

  public async getRoom(roomCode: string): Promise<RaceRoom | null> {
    const room = this.rooms.get(roomCode);
    return room ? cloneRoom(room) : null;
  }

  public async joinRoom(
    roomCode: string,
    player: Omit<RacePlayer, 'seatIndex' | 'isHost'>,
  ): Promise<JoinRoomResult> {
    return this.withRoomLock(roomCode, () => {
      const room = this.rooms.get(roomCode);
      if (!room) {
        throw new RoomError('ROOM_NOT_FOUND', 'Race room was not found', 404);
      }

      const existingPlayer = room.players.find(
        (candidate) => candidate.playerKey === player.playerKey,
      );
      if (existingPlayer) {
        existingPlayer.isConnected = true;
        existingPlayer.displayName = player.displayName;
        room.version += 1;
        return { room: cloneRoom(room), joinedPlayer: structuredClone(existingPlayer) };
      }

      if (room.status !== 'WAITING') {
        throw new RoomError('RACE_IN_PROGRESS', 'Cannot join a race that has already started', 409);
      }

      if (room.players.length >= MAX_RACE_PLAYERS) {
        throw new RoomError('ROOM_FULL', 'Room has reached the maximum of 4 players', 409);
      }

      const takenSeats = new Set(room.players.map((candidate) => candidate.seatIndex));
      let nextSeatIndex = 0;
      while (takenSeats.has(nextSeatIndex) && nextSeatIndex < MAX_RACE_PLAYERS) {
        nextSeatIndex += 1;
      }

      const joinedPlayer: RacePlayer = {
        ...player,
        seatIndex: nextSeatIndex,
        isHost: false,
      };
      room.players.push(joinedPlayer);
      room.version += 1;

      return { room: cloneRoom(room), joinedPlayer: structuredClone(joinedPlayer) };
    });
  }

  public async leaveRoom(roomCode: string, playerKey: string): Promise<LeaveRoomResult> {
    return this.withRoomLock(roomCode, () => {
      const room = this.rooms.get(roomCode);
      if (!room) {
        return { room: null, removedPlayerKey: playerKey };
      }

      const playerExists = room.players.some((player) => player.playerKey === playerKey);
      if (!playerExists) {
        return { room: cloneRoom(room), removedPlayerKey: playerKey };
      }

      room.players = room.players.filter((player) => player.playerKey !== playerKey);
      if (room.players.length === 0) {
        this.rooms.delete(roomCode);
        return { room: null, removedPlayerKey: playerKey };
      }

      if (room.hostPlayerKey === playerKey) {
        const nextHost = room.players[0];
        if (nextHost) {
          room.hostPlayerKey = nextHost.playerKey;
          nextHost.isHost = true;
          nextHost.isReady = true;
        }
      }

      room.version += 1;
      return { room: cloneRoom(room), removedPlayerKey: playerKey };
    });
  }

  public async setPlayerReady(
    roomCode: string,
    playerKey: string,
    isReady: boolean,
  ): Promise<RaceRoom> {
    return this.withRoomLock(roomCode, () => {
      const room = this.rooms.get(roomCode);
      if (!room) {
        throw new RoomError('ROOM_NOT_FOUND', 'Race room was not found', 404);
      }
      if (room.status !== 'WAITING') {
        throw new RoomError('INVALID_STATE', 'Cannot change ready state once race starts', 409);
      }

      const player = room.players.find((candidate) => candidate.playerKey === playerKey);
      if (!player) {
        throw new RoomError('NOT_IN_ROOM', 'Player is not in this room', 403);
      }

      player.isReady = player.isHost ? true : isReady;
      room.version += 1;
      return cloneRoom(room);
    });
  }

  public async startCountdown(params: {
    roomCode: string;
    hostPlayerKey: string;
    words: string[];
    expectedChars: number;
    countdownMs: number;
  }): Promise<StartCountdownResult> {
    return this.withRoomLock(params.roomCode, () => {
      const room = this.rooms.get(params.roomCode);
      if (!room) {
        throw new RoomError('ROOM_NOT_FOUND', 'Race room was not found', 404);
      }
      if (room.hostPlayerKey !== params.hostPlayerKey) {
        throw new RoomError('NOT_HOST', 'Only the host can start the race', 403);
      }
      if (room.status !== 'WAITING') {
        throw new RoomError('INVALID_STATE', 'Race has already started', 409);
      }

      const nowMs = this.clock.nowMs();
      const startAtEpochMs = nowMs + params.countdownMs;

      room.status = 'COUNTDOWN';
      room.words = [...params.words];
      room.expectedChars = params.expectedChars;
      room.countdownStartedAtMs = nowMs;
      room.startedAtMs = startAtEpochMs;
      room.graceDeadlineMs = null;
      room.endedAtMs = null;
      room.version += 1;

      return { room: cloneRoom(room), startAtEpochMs };
    });
  }

  public async advanceToRacing(roomCode: string): Promise<RaceRoom | null> {
    return this.withRoomLock(roomCode, () => {
      const room = this.rooms.get(roomCode);
      if (!room || room.status !== 'COUNTDOWN' || room.startedAtMs === null) {
        return null;
      }

      if (this.clock.nowMs() < room.startedAtMs) {
        return null;
      }

      room.status = 'RACING';
      room.version += 1;
      return cloneRoom(room);
    });
  }

  public async updateProgress(
    roomCode: string,
    playerKey: string,
    progress: PlayerProgressUpdateInput,
  ): Promise<ProgressMutationResult> {
    return this.withRoomLock(roomCode, () => {
      const room = this.rooms.get(roomCode);
      if (!room) {
        throw new RoomError('ROOM_NOT_FOUND', 'Race room was not found', 404);
      }

      const nowMs = this.clock.nowMs();
      let didTransitionToRacing = false;

      if (room.status === 'COUNTDOWN' && room.startedAtMs !== null && nowMs >= room.startedAtMs) {
        room.status = 'RACING';
        didTransitionToRacing = true;
      }

      if (room.status !== 'RACING' || room.startedAtMs === null) {
        throw new RoomError('RACE_NOT_ACTIVE', 'Race is not currently active', 409);
      }

      const player = room.players.find((candidate) => candidate.playerKey === playerKey);
      if (!player) {
        throw new RoomError('NOT_IN_ROOM', 'Player is not in this room', 403);
      }

      if (player.finished) {
        return { room: cloneRoom(room), serverNowMs: nowMs, didTransitionToRacing };
      }

      const elapsedMs = Math.max(nowMs - room.startedAtMs, 100);
      validateRaceProgressInput(room, player, progress, elapsedMs);

      const metrics = calculateWpmMetrics({
        charCorrect: progress.correctChars,
        charIncorrect: progress.incorrectChars,
        charExtra: progress.extraChars,
        durationMs: elapsedMs,
      });

      const wordCompletionRatio =
        room.words.length > 0 ? progress.wordIndex / room.words.length : 0;
      const charCompletionRatio =
        room.expectedChars > 0 ? progress.correctChars / room.expectedChars : 0;
      const progressPct = Math.min(
        99.9,
        Math.max(0, roundToTwoDecimals(Math.max(wordCompletionRatio, charCompletionRatio) * 100)),
      );

      player.wordIndex = progress.wordIndex;
      player.charIndex = progress.charIndex;
      player.correctChars = progress.correctChars;
      player.incorrectChars = progress.incorrectChars;
      player.extraChars = progress.extraChars;
      player.missedChars = progress.missedChars;
      player.wpm = metrics.wpm;
      player.rawWpm = metrics.rawWpm;
      player.accuracy = metrics.accuracy;
      player.progressPct = progressPct;
      room.version += 1;

      return { room: cloneRoom(room), serverNowMs: nowMs, didTransitionToRacing };
    });
  }

  public async markPlayerFinished(params: {
    roomCode: string;
    playerKey: string;
    progress: PlayerProgressUpdateInput;
    gracePeriodMs: number;
  }): Promise<FinishMutationResult> {
    return this.withRoomLock(params.roomCode, () => {
      const room = this.rooms.get(params.roomCode);
      if (!room) {
        throw new RoomError('ROOM_NOT_FOUND', 'Race room was not found', 404);
      }

      const nowMs = this.clock.nowMs();
      if (room.status === 'COUNTDOWN' && room.startedAtMs !== null && nowMs >= room.startedAtMs) {
        room.status = 'RACING';
      }

      if (room.status !== 'RACING' || room.startedAtMs === null) {
        throw new RoomError('RACE_NOT_ACTIVE', 'Race is not active', 409);
      }

      const player = room.players.find((candidate) => candidate.playerKey === params.playerKey);
      if (!player) {
        throw new RoomError('NOT_IN_ROOM', 'Player is not in this room', 403);
      }

      if (player.finished) {
        return {
          room: cloneRoom(room),
          serverNowMs: nowMs,
          shouldScheduleGraceTimer: false,
          isFinalizationWinner: false,
        };
      }

      const elapsedMs = Math.max(nowMs - room.startedAtMs, 500);
      validateRaceProgressInput(room, player, params.progress, elapsedMs);

      const minimumRequiredWordIndex = Math.max(0, room.words.length - 1);
      const totalAccountedChars =
        params.progress.correctChars + params.progress.incorrectChars + params.progress.missedChars;
      const reachedEnd =
        params.progress.wordIndex >= minimumRequiredWordIndex &&
        totalAccountedChars >= Math.floor(room.expectedChars * 0.75);

      if (!reachedEnd) {
        throw new RoomError('RACE_NOT_COMPLETE', 'Passage has not been completed yet', 400);
      }

      const metrics = calculateWpmMetrics({
        charCorrect: params.progress.correctChars,
        charIncorrect: params.progress.incorrectChars,
        charExtra: params.progress.extraChars,
        durationMs: elapsedMs,
      });

      player.wordIndex = room.words.length;
      player.charIndex = 0;
      player.correctChars = params.progress.correctChars;
      player.incorrectChars = params.progress.incorrectChars;
      player.extraChars = params.progress.extraChars;
      player.missedChars = params.progress.missedChars;
      player.wpm = metrics.wpm;
      player.rawWpm = metrics.rawWpm;
      player.accuracy = metrics.accuracy;
      player.progressPct = 100;
      player.finished = true;
      player.finishedAtMs = nowMs;
      player.elapsedMs = elapsedMs;

      const allFinished = room.players.every((candidate) => candidate.finished);
      let shouldScheduleGraceTimer = false;
      let isFinalizationWinner = false;

      if (allFinished) {
        room.status = 'FINISHED';
        room.endedAtMs = nowMs;
        isFinalizationWinner = true;
      } else if (room.graceDeadlineMs === null) {
        room.graceDeadlineMs = nowMs + params.gracePeriodMs;
        shouldScheduleGraceTimer = true;
      }

      room.version += 1;

      return {
        room: cloneRoom(room),
        serverNowMs: nowMs,
        shouldScheduleGraceTimer,
        isFinalizationWinner,
      };
    });
  }

  public async finalizeIfGraceElapsed(roomCode: string): Promise<GraceFinalizeResult> {
    return this.withRoomLock(roomCode, () => {
      const room = this.rooms.get(roomCode);
      if (!room || room.status !== 'RACING' || room.graceDeadlineMs === null) {
        return { room: null, isFinalizationWinner: false };
      }

      const nowMs = this.clock.nowMs();
      if (nowMs < room.graceDeadlineMs) {
        return { room: null, isFinalizationWinner: false };
      }

      room.status = 'FINISHED';
      room.endedAtMs = nowMs;
      room.version += 1;
      return { room: cloneRoom(room), isFinalizationWinner: true };
    });
  }

  public async resetToLobby(roomCode: string, hostPlayerKey: string): Promise<RaceRoom> {
    return this.withRoomLock(roomCode, () => {
      const room = this.rooms.get(roomCode);
      if (!room) {
        throw new RoomError('ROOM_NOT_FOUND', 'Race room was not found', 404);
      }
      if (room.hostPlayerKey !== hostPlayerKey) {
        throw new RoomError('NOT_HOST', 'Only the host can start a rematch', 403);
      }
      if (room.status !== 'FINISHED') {
        throw new RoomError('INVALID_STATE', 'Room can only reset after a race finishes', 409);
      }

      room.status = 'WAITING';
      room.words = [];
      room.expectedChars = 0;
      room.countdownStartedAtMs = null;
      room.startedAtMs = null;
      room.graceDeadlineMs = null;
      room.endedAtMs = null;

      room.players = room.players.map((player) => ({
        ...player,
        isReady: player.isHost,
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
      }));
      room.version += 1;

      return cloneRoom(room);
    });
  }
}

