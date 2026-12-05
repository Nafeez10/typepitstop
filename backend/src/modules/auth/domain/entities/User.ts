import { z } from 'zod';

export const BUILT_IN_THEME_IDS = new Set([
  'stealth',
  'stealth-noir',
  'serika-dark',
  'dracula',
  'nord',
  'carbon',
  'paper',
]);

export const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

const baseCustomThemePaletteSchema = z.object({
  bg: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color'),
  bgSubtle: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color'),
  text: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color'),
  subText: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color'),
  accent: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color'),
  accentText: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color'),
  error: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color'),
  border: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color'),
  logo: z.string().regex(HEX_COLOR_REGEX, 'Invalid hex color').optional(),
  isDark: z.boolean(),
});

export const customThemePaletteSchema = baseCustomThemePaletteSchema.transform((palette) => ({
  ...palette,
  logo: palette.logo ?? palette.accent,
}));

export type CustomThemePalette = z.infer<typeof customThemePaletteSchema>;

export const userTypingPreferencesSchema = z.object({
  showLiveWpm: z.boolean().default(false),
  showLiveAccuracy: z.boolean().default(false),
  smoothCaret: z.enum(['off', 'slow', 'medium', 'fast']).default('medium'),
  caretStyle: z.enum(['line', 'block', 'underline']).default('line'),
  focusDimming: z.boolean().default(true),
  raceTrackPosition: z.enum(['top', 'bottom']).default('top'),
});

export type UserTypingPreferences = z.infer<typeof userTypingPreferencesSchema>;

export const DEFAULT_USER_PREFERENCES: UserTypingPreferences = userTypingPreferencesSchema.parse({});

export interface CustomTheme {
  id: string;
  userId: string;
  name: string;
  palette: CustomThemePalette;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserProps {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  isEmailVerified: boolean;
  preferredTheme: string;
  preferredIndicator: 'words' | 'percentage';
  preferences: UserTypingPreferences;
  createdAt: Date;
  updatedAt: Date;
}

export class User {
  public readonly id: string;
  public readonly username: string;
  public readonly email: string;
  public readonly passwordHash: string;
  public readonly isEmailVerified: boolean;
  public readonly preferredTheme: string;
  public readonly preferredIndicator: 'words' | 'percentage';
  public readonly preferences: UserTypingPreferences;
  public readonly createdAt: Date;
  public readonly updatedAt: Date;

  constructor(props: UserProps) {
    this.id = props.id;
    this.username = User.normalizeUsername(props.username);
    this.email = User.normalizeEmail(props.email);
    this.passwordHash = props.passwordHash;
    this.isEmailVerified = props.isEmailVerified;
    this.preferredTheme = props.preferredTheme;
    this.preferredIndicator = props.preferredIndicator;
    this.preferences = userTypingPreferencesSchema.parse(props.preferences ?? {});
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  public static normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  public static normalizeUsername(username: string): string {
    return username.trim().toLowerCase();
  }
}
