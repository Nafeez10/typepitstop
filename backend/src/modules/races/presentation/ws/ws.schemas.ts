import { z } from 'zod';

const roomCodeField = z.string().trim().min(4).max(8);

const progressFields = {
  wordIndex: z.number().int().min(0).max(500),
  charIndex: z.number().int().min(0).max(100),
  correctChars: z.number().int().min(0).max(10_000),
  incorrectChars: z.number().int().min(0).max(10_000),
  extraChars: z.number().int().min(0).max(10_000),
  missedChars: z.number().int().min(0).max(10_000),
};

export const incomingWsMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('ROOM_JOIN'),
    roomCode: roomCodeField,
  }),
  z.object({
    type: z.literal('ROOM_LEAVE'),
    roomCode: roomCodeField,
  }),
  z.object({
    type: z.literal('PLAYER_READY'),
    roomCode: roomCodeField,
    isReady: z.boolean(),
  }),
  z.object({
    type: z.literal('RACE_START'),
    roomCode: roomCodeField,
  }),
  z.object({
    type: z.literal('RACE_PROGRESS'),
    roomCode: roomCodeField,
    ...progressFields,
  }),
  z.object({
    type: z.literal('RACE_FINISH'),
    roomCode: roomCodeField,
    ...progressFields,
  }),
  z.object({
    type: z.literal('RACE_REMATCH'),
    roomCode: roomCodeField,
  }),
  z.object({
    type: z.literal('PING'),
  }),
]);

export type IncomingWsMessage = z.infer<typeof incomingWsMessageSchema>;

