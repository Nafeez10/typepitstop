import { createContext } from 'react';
import type {
  RaceMode,
  RaceRoomState,
  RaceTickPlayerSnapshot,
  RankedRacePlayer,
} from '@/types';

export type WsConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export type OutgoingWsCommand =
  | { type: 'ROOM_JOIN'; roomCode: string }
  | { type: 'ROOM_LEAVE'; roomCode: string }
  | { type: 'PLAYER_READY'; roomCode: string; isReady: boolean }
  | { type: 'RACE_START'; roomCode: string }
  | {
      type: 'RACE_PROGRESS';
      roomCode: string;
      wordIndex: number;
      charIndex: number;
      correctChars: number;
      incorrectChars: number;
      extraChars: number;
      missedChars: number;
    }
  | {
      type: 'RACE_FINISH';
      roomCode: string;
      wordIndex: number;
      charIndex: number;
      correctChars: number;
      incorrectChars: number;
      extraChars: number;
      missedChars: number;
    }
  | { type: 'RACE_REMATCH'; roomCode: string }
  | { type: 'PING' };

export type IncomingWsEvent =
  | { type: 'WS_CONNECTED'; playerKey: string; displayName: string }
  | { type: 'ROOM_JOINED'; roomCode: string; selfPlayerKey: string; room: RaceRoomState }
  | { type: 'ROOM_SNAPSHOT'; roomCode: string; room: RaceRoomState }
  | { type: 'ROOM_RESYNC'; roomCode: string; room: RaceRoomState }
  | {
      type: 'RACE_COUNTDOWN';
      roomCode: string;
      startAtEpochMs: number;
      words: string[];
      mode: RaceMode;
      modeValue: number;
    }
  | { type: 'RACE_STARTED'; roomCode: string; startedAtMs: number }
  | {
      type: 'RACE_TICK';
      roomCode: string;
      serverNowMs: number;
      players: RaceTickPlayerSnapshot[];
    }
  | {
      type: 'RACE_RESULTS';
      roomCode: string;
      raceId: string;
      winnerPlayerKey: string | null;
      winnerWpm: number;
      rankings: RankedRacePlayer[];
    }
  | { type: 'WS_ERROR'; code: string; message: string }
  | { type: 'PONG' };

export type WsEventListener = (event: IncomingWsEvent) => void;

export interface SocketContextValue {
  status: WsConnectionStatus;
  ensureConnected: () => Promise<void>;
  sendCommand: (command: OutgoingWsCommand) => void;
  subscribe: (listener: WsEventListener) => () => void;
}

export const SocketContext = createContext<SocketContextValue | null>(null);

