import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import type { RaceMode, RacePlayer, RaceRoom } from '../entities/RaceRoom';
import type { RankedRacePlayer } from '../rules/raceRanking';

export interface PlayerProgressUpdateInput {
  wordIndex: number;
  charIndex: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
}

export interface JoinRoomResult {
  room: RaceRoom;
  joinedPlayer: RacePlayer;
}

export interface LeaveRoomResult {
  room: RaceRoom | null;
  removedPlayerKey: string;
}

export interface StartCountdownResult {
  room: RaceRoom;
  startAtEpochMs: number;
}

export interface ProgressMutationResult {
  room: RaceRoom;
  serverNowMs: number;
  didTransitionToRacing: boolean;
}

export interface FinishMutationResult {
  room: RaceRoom;
  serverNowMs: number;
  shouldScheduleGraceTimer: boolean;
  isFinalizationWinner: boolean;
}

export interface GraceFinalizeResult {
  room: RaceRoom | null;
  isFinalizationWinner: boolean;
}

export interface IRoomStore {
  createRoom(room: RaceRoom): Promise<RaceRoom>;
  getRoom(roomCode: string): Promise<RaceRoom | null>;
  joinRoom(
    roomCode: string,
    player: Omit<RacePlayer, 'seatIndex' | 'isHost'>,
  ): Promise<JoinRoomResult>;
  leaveRoom(roomCode: string, playerKey: string): Promise<LeaveRoomResult>;
  setPlayerReady(roomCode: string, playerKey: string, isReady: boolean): Promise<RaceRoom>;
  startCountdown(params: {
    roomCode: string;
    hostPlayerKey: string;
    words: string[];
    expectedChars: number;
    countdownMs: number;
  }): Promise<StartCountdownResult>;
  advanceToRacing(roomCode: string): Promise<RaceRoom | null>;
  updateProgress(
    roomCode: string,
    playerKey: string,
    progress: PlayerProgressUpdateInput,
  ): Promise<ProgressMutationResult>;
  markPlayerFinished(params: {
    roomCode: string;
    playerKey: string;
    progress: PlayerProgressUpdateInput;
    gracePeriodMs: number;
  }): Promise<FinishMutationResult>;
  finalizeIfGraceElapsed(roomCode: string): Promise<GraceFinalizeResult>;
  resetToLobby(roomCode: string, hostPlayerKey: string): Promise<RaceRoom>;
}

export type RoomFrame =
  | {
      type: 'ROOM_SNAPSHOT';
      roomCode: string;
      room: Omit<RaceRoom, 'words'> & { words: string[] };
    }
  | {
      type: 'RACE_COUNTDOWN';
      roomCode: string;
      startAtEpochMs: number;
      words: string[];
      mode: RaceMode;
      modeValue: number;
    }
  | {
      type: 'RACE_STARTED';
      roomCode: string;
      startedAtMs: number;
    }
  | {
      type: 'RACE_TICK';
      roomCode: string;
      serverNowMs: number;
      players: Array<{
        playerKey: string;
        displayName: string;
        seatIndex: number;
        wordIndex: number;
        charIndex: number;
        progressPct: number;
        wpm: number;
        rawWpm: number;
        accuracy: number;
        finished: boolean;
      }>;
    }
  | {
      type: 'RACE_RESULTS';
      roomCode: string;
      raceId: string;
      winnerPlayerKey: string | null;
      winnerWpm: number;
      rankings: RankedRacePlayer[];
    }
  | {
      type: 'ROOM_RESYNC';
      roomCode: string;
      room: RaceRoom;
    };

export interface IRoomEventBus {
  publish(roomCode: string, frame: RoomFrame): Promise<void>;
  subscribe(roomCode: string, onFrame: (frame: RoomFrame) => void): () => void;
}

export interface IRaceTimerScheduler {
  scheduleCountdown(roomId: string, roomCode: string, delayMs: number): Promise<void>;
  scheduleGraceTimeout(roomId: string, roomCode: string, delayMs: number): Promise<void>;
}

export interface CompletedRacePersistPayload {
  raceId: string;
  roomCode: string;
  mode: RaceMode;
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
  wordCount: number;
  startedAtIso: string;
  endedAtIso: string;
  winnerPlayerKey: string | null;
  winnerWpm: number;
  rankings: RankedRacePlayer[];
}

export interface IRacePersistRetryQueue {
  enqueue(payload: CompletedRacePersistPayload): Promise<void>;
}

export interface IRaceRepository {
  saveCompletedRace(
    payload: CompletedRacePersistPayload,
    transaction?: TransactionContext,
  ): Promise<void>;
}

