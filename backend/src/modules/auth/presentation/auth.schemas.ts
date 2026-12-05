import { z } from 'zod';
import { customThemePaletteSchema } from '../domain/entities/User';

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username must be at most 24 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Username may only contain letters, numbers, underscores, and hyphens'),
  email: z.string().trim().email('Invalid email address').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required').max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(16, 'Invalid verification token').max(256),
});

export const resendVerificationSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Invalid reset token').max(256),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
});

export const updatePreferencesSchema = z.object({
  preferredTheme: z.string().trim().min(1).max(64).optional(),
  preferredIndicator: z.enum(['words', 'percentage']).optional(),
  preferences: z
    .object({
      showLiveWpm: z.boolean().optional(),
      showLiveAccuracy: z.boolean().optional(),
      smoothCaret: z.enum(['off', 'slow', 'medium', 'fast']).optional(),
      caretStyle: z.enum(['line', 'block', 'underline']).optional(),
      focusDimming: z.boolean().optional(),
      raceTrackPosition: z.enum(['top', 'bottom']).optional(),
    })
    .optional(),
});

export const createCustomThemeSchema = z.object({
  name: z.string().trim().min(2, 'Theme name must be at least 2 characters').max(32),
  palette: customThemePaletteSchema,
});

export const updateCustomThemeSchema = z
  .object({
    name: z.string().trim().min(2).max(32).optional(),
    palette: customThemePaletteSchema.optional(),
  })
  .refine((payload) => payload.name !== undefined || payload.palette !== undefined, {
    message: 'Provide name or palette to update',
  });

export const themeIdParamSchema = z.object({
  themeId: z.string().uuid('Invalid theme identifier'),
});

export const updateGuestNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters')
    .max(24, 'Display name must be at most 24 characters')
    .regex(/^[a-zA-Z0-9 _-]+$/, 'Display name contains unsupported characters'),
});

export const emailJobWebhookSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('verify_email'),
    recipientEmail: z.string().email(),
    username: z.string(),
    verificationLink: z.string().url(),
  }),
  z.object({
    kind: z.literal('reset_password'),
    recipientEmail: z.string().email(),
    username: z.string(),
    resetLink: z.string().url(),
  }),
]);

