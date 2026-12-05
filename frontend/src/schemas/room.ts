import { z } from 'zod';

export const createRoomSchema = z.object({
  mode: z.enum(['words', 'quote']),
  modeValue: z.number().int().min(10).max(100),
  punctuation: z.boolean(),
  numbers: z.boolean(),
});

export const joinRoomSchema = z.object({
  roomCode: z
    .string()
    .trim()
    .min(4, 'Enter the 6-character room code')
    .max(8, 'Room code cannot exceed 8 characters')
    .regex(/^[a-zA-Z0-9]+$/, 'Letters and numbers only'),
});

export const guestDisplayNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters')
    .max(24, 'Display name must be at most 24 characters')
    .regex(/^[a-zA-Z0-9 _-]+$/, 'Letters, numbers, spaces, underscores, and hyphens only'),
});

export type CreateRoomFormValues = z.infer<typeof createRoomSchema>;
export type JoinRoomFormValues = z.infer<typeof joinRoomSchema>;
export type GuestDisplayNameFormValues = z.infer<typeof guestDisplayNameSchema>;

