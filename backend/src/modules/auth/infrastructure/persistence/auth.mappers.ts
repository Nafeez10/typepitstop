import {
  User,
  userTypingPreferencesSchema,
  type CustomTheme,
} from '../../domain/entities/User';
import type {
  GuestSession,
  OneTimeTokenRecord,
  RefreshTokenRecord,
} from '../../domain/entities/AuthTokens';
import type {
  emailVerificationTokens,
  guestSessions,
  passwordResetTokens,
  refreshTokens,
  userCustomThemes,
  users,
} from './auth.schema';

type UserRow = typeof users.$inferSelect;
type CustomThemeRow = typeof userCustomThemes.$inferSelect;
type RefreshTokenRow = typeof refreshTokens.$inferSelect;
type VerificationTokenRow = typeof emailVerificationTokens.$inferSelect;
type PasswordResetTokenRow = typeof passwordResetTokens.$inferSelect;
type GuestSessionRow = typeof guestSessions.$inferSelect;

export const mapUserRowToDomain = (row: UserRow): User => {
  const parsedPreferences = userTypingPreferencesSchema.safeParse(row.preferences ?? {});
  return new User({
    id: row.id,
    username: row.username,
    email: row.email,
    passwordHash: row.passwordHash,
    isEmailVerified: row.isEmailVerified,
    preferredTheme: row.preferredTheme,
    preferredIndicator: row.preferredIndicator === 'words' ? 'words' : 'percentage',
    preferences: parsedPreferences.success
      ? parsedPreferences.data
      : userTypingPreferencesSchema.parse({}),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });
};

export const mapCustomThemeRowToDomain = (row: CustomThemeRow): CustomTheme => ({
  id: row.id,
  userId: row.userId,
  name: row.name,
  palette: {
    ...row.palette,
    logo: row.palette.logo ?? row.palette.accent,
  },
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export const mapRefreshTokenRowToDomain = (row: RefreshTokenRow): RefreshTokenRecord => ({
  id: row.id,
  userId: row.userId,
  familyId: row.familyId,
  tokenHash: row.tokenHash,
  expiresAt: row.expiresAt,
  revokedAt: row.revokedAt,
  replacedByTokenId: row.replacedByTokenId,
  createdAt: row.createdAt,
});

export const mapOneTimeTokenRowToDomain = (
  row: VerificationTokenRow | PasswordResetTokenRow,
): OneTimeTokenRecord => ({
  id: row.id,
  userId: row.userId,
  tokenHash: row.tokenHash,
  expiresAt: row.expiresAt,
  usedAt: row.usedAt,
  createdAt: row.createdAt,
});

export const mapGuestSessionRowToDomain = (row: GuestSessionRow): GuestSession => ({
  id: row.id,
  displayName: row.displayName,
  lastSeenAt: row.lastSeenAt,
  expiresAt: row.expiresAt,
  createdAt: row.createdAt,
});
