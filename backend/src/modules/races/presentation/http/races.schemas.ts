import { z } from 'zod';

export const createRoomSchema = z.object({
  mode: z.enum(['words', 'quote']).default('words'),
  modeValue: z.number().int().min(10).max(100).default(25),
  punctuation: z.boolean().default(false),
  numbers: z.boolean().default(false),
});

export const roomCodeParamSchema = z.object({
  roomCode: z
    .string()
    .trim()
    .min(4)
    .max(8)
    .regex(/^[A-Za-z0-9]+$/, 'Invalid room code'),
});

export const timerJobWebhookSchema = z.object({
  roomId: z.string().uuid(),
  roomCode: z.string().min(4).max(8),
});

export const persistRaceWebhookSchema = z.object({
  raceId: z.string().uuid(),
  roomCode: z.string(),
  mode: z.enum(['words', 'quote']),
  modeValue: z.number().int(),
  punctuation: z.boolean(),
  numbers: z.boolean(),
  wordCount: z.number().int(),
  startedAtIso: z.string(),
  endedAtIso: z.string(),
  winnerPlayerKey: z.string().nullable(),
  winnerWpm: z.number(),
  rankings: z.array(z.any()),
});

