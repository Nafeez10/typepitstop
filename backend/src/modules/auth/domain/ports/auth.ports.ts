import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import type {
  CustomTheme,
  CustomThemePalette,
  User,
  UserTypingPreferences,
} from '../entities/User';
import type {
  GuestSession,
  OneTimeTokenRecord,
  RefreshTokenRecord,
} from '../entities/AuthTokens';

export interface CreateUserInput {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  isEmailVerified: boolean;
  preferredTheme: string;
  preferredIndicator: 'words' | 'percentage';
  preferences?: UserTypingPreferences;
}

export interface UpdateUserPreferencesInput {
  preferredTheme?: string;
  preferredIndicator?: 'words' | 'percentage';
  preferences?: UserTypingPreferences;
}

export interface IUserRepository {
  findById(userId: string, transaction?: TransactionContext): Promise<User | null>;
  findByIdForUpdate(userId: string, transaction: TransactionContext): Promise<User | null>;
  findByEmail(email: string, transaction?: TransactionContext): Promise<User | null>;
  findByUsername(username: string, transaction?: TransactionContext): Promise<User | null>;
  create(input: CreateUserInput, transaction?: TransactionContext): Promise<User>;
  markEmailVerified(userId: string, transaction?: TransactionContext): Promise<void>;
  updatePasswordHash(
    userId: string,
    passwordHash: string,
    transaction?: TransactionContext,
  ): Promise<void>;
  updatePreferences(
    userId: string,
    preferences: UpdateUserPreferencesInput,
    transaction?: TransactionContext,
  ): Promise<User>;
}

export interface ICustomThemeRepository {
  listByUser(userId: string, transaction?: TransactionContext): Promise<CustomTheme[]>;
  findByIdForUser(
    themeId: string,
    userId: string,
    transaction?: TransactionContext,
  ): Promise<CustomTheme | null>;
  findByNameForUser(
    name: string,
    userId: string,
    transaction?: TransactionContext,
  ): Promise<CustomTheme | null>;
  countByUser(userId: string, transaction?: TransactionContext): Promise<number>;
  create(
    input: { id: string; userId: string; name: string; palette: CustomThemePalette },
    transaction?: TransactionContext,
  ): Promise<CustomTheme>;
  update(
    input: { themeId: string; userId: string; name?: string; palette?: CustomThemePalette },
    transaction?: TransactionContext,
  ): Promise<CustomTheme | null>;
  deleteForUser(
    themeId: string,
    userId: string,
    transaction?: TransactionContext,
  ): Promise<boolean>;
}

export interface ITokenRepository {
  createRefreshToken(
    record: Omit<RefreshTokenRecord, 'revokedAt' | 'replacedByTokenId' | 'createdAt'>,
    transaction?: TransactionContext,
  ): Promise<void>;
  findRefreshTokenByHash(
    tokenHash: string,
    transaction?: TransactionContext,
  ): Promise<RefreshTokenRecord | null>;
  revokeRefreshToken(
    tokenId: string,
    revokedAt: Date,
    replacedByTokenId: string | null,
    transaction?: TransactionContext,
  ): Promise<void>;
  revokeRefreshTokenFamily(
    familyId: string,
    revokedAt: Date,
    transaction?: TransactionContext,
  ): Promise<void>;
  revokeAllUserRefreshTokens(
    userId: string,
    revokedAt: Date,
    transaction?: TransactionContext,
  ): Promise<void>;
  createEmailVerificationToken(
    record: Omit<OneTimeTokenRecord, 'usedAt' | 'createdAt'>,
    transaction?: TransactionContext,
  ): Promise<void>;
  findEmailVerificationByHash(
    tokenHash: string,
    transaction?: TransactionContext,
  ): Promise<OneTimeTokenRecord | null>;
  markEmailVerificationUsed(
    tokenId: string,
    usedAt: Date,
    transaction?: TransactionContext,
  ): Promise<void>;
  createPasswordResetToken(
    record: Omit<OneTimeTokenRecord, 'usedAt' | 'createdAt'>,
    transaction?: TransactionContext,
  ): Promise<void>;
  findPasswordResetByHash(
    tokenHash: string,
    transaction?: TransactionContext,
  ): Promise<OneTimeTokenRecord | null>;
  markPasswordResetUsed(
    tokenId: string,
    usedAt: Date,
    transaction?: TransactionContext,
  ): Promise<void>;
}

export interface IGuestSessionRepository {
  findById(sessionId: string): Promise<GuestSession | null>;
  create(session: Omit<GuestSession, 'createdAt'>): Promise<GuestSession>;
  touchAndExtend(sessionId: string, lastSeenAt: Date, expiresAt: Date): Promise<void>;
  updateDisplayName(sessionId: string, displayName: string): Promise<GuestSession | null>;
}

export interface IPasswordHasher {
  hash(plainPassword: string): Promise<string>;
  verify(passwordHash: string, plainPassword: string): Promise<boolean>;
}

export interface AccessTokenPayload {
  sub: string;
  username: string;
  tokenType: 'access';
}

export interface ITokenProvider {
  signAccessToken(payload: { userId: string; username: string }): string;
  verifyAccessToken(token: string): AccessTokenPayload;
  hashOpaqueToken(rawToken: string): string;
}

export interface IWsTicketStore {
  issueTicket(
    ticket: string,
    payload: { userId: string; username: string },
    ttlSeconds: number,
  ): Promise<void>;
  consumeTicket(ticket: string): Promise<{ userId: string; username: string } | null>;
}

export type EmailJobPayload =
  | {
      kind: 'verify_email';
      recipientEmail: string;
      username: string;
      verificationLink: string;
    }
  | {
      kind: 'reset_password';
      recipientEmail: string;
      username: string;
      resetLink: string;
    };

export interface IEmailQueue {
  enqueue(job: EmailJobPayload): Promise<void>;
}

export interface IEmailSender {
  send(message: {
    toEmail: string;
    toName: string;
    subject: string;
    htmlContent: string;
    textContent: string;
  }): Promise<void>;
}
