import { z } from 'zod';

export const generatePassageQuerySchema = z.object({
  mode: z.enum(['time', 'words', 'quote']).default('words'),
  modeValue: z.coerce.number().int().min(10).max(200).default(25),
  punctuation: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
  numbers: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});

export const wpmTimelinePointSchema = z.object({
  second: z.number().int().min(1).max(3600),
  wpm: z.number().min(0).max(400),
  rawWpm: z.number().min(0).max(400),
  errors: z.number().int().min(0).max(500),
});

export const submitSoloResultSchema = z.object({
  passageToken: z.string().trim().min(16).max(256),
  charCorrect: z.number().int().min(0).max(20_000),
  charIncorrect: z.number().int().min(0).max(20_000),
  charExtra: z.number().int().min(0).max(20_000),
  charMissed: z.number().int().min(0).max(20_000),
  durationMs: z.number().int().min(1000).max(600_000),
  wpmTimeline: z.array(wpmTimelinePointSchema).max(600).default([]),
});

export const historyQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  mode: z.enum(['time', 'words', 'quote', 'race']).optional(),
});

