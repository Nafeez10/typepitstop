import type { RaceMode, RaceRoomState } from '@/types';

export interface CreateRoomPayload {
  mode: RaceMode;
  modeValue: number;
  punctuation: boolean;
  numbers: boolean;
}

export interface RoomResponse {
  room: RaceRoomState;
}

