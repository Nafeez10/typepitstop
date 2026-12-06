import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CreateCustomThemeUseCase } from '../../src/modules/auth/application/CreateCustomThemeUseCase';
import { DeleteCustomThemeUseCase } from '../../src/modules/auth/application/DeleteCustomThemeUseCase';
import { LoginUseCase } from '../../src/modules/auth/application/LoginUseCase';
import { RefreshTokenUseCase } from '../../src/modules/auth/application/RefreshTokenUseCase';
import { RegisterUseCase } from '../../src/modules/auth/application/RegisterUseCase';
import { ResetPasswordUseCase } from '../../src/modules/auth/application/ResetPasswordUseCase';
import { ResolveGuestSessionUseCase } from '../../src/modules/auth/application/ResolveGuestSessionUseCase';
import { UpdatePreferencesUseCase } from '../../src/modules/auth/application/UpdatePreferencesUseCase';
import { VerifyEmailUseCase } from '../../src/modules/auth/application/VerifyEmailUseCase';
import type {
  GuestSession,
  OneTimeTokenRecord,
  RefreshTokenRecord,
} from '../../src/modules/auth/domain/entities/AuthTokens';
import {
  DEFAULT_USER_PREFERENCES,
  User,
  type CustomTheme,
  type CustomThemePalette,
} from '../../src/modules/auth/domain/entities/User';
import type {
  CreateUserInput,
  EmailJobPayload,
  ICustomThemeRepository,
  IEmailQueue,
  IGuestSessionRepository,
  IPasswordHasher,
  ITokenProvider,
  ITokenRepository,
  IUserRepository,
  UpdateUserPreferencesInput,
} from '../../src/modules/auth/domain/ports/auth.ports';
import { CookieSigner } from '../../src/modules/auth/infrastructure/security/CookieSigner';
import { AuthError, TokenReuseDetectedError } from '../../src/shared/domain/AppError';
import { isOriginAllowed } from '../../src/shared/security/originMatcher';
import type { IClock } from '../../shared/domain/IClock';
import type { IIdGenerator } from '../../shared/domain/IIdGenerator';
import type { IUnitOfWork, TransactionContext } from '../../shared/domain/IUnitOfWork';

class FakeClock implements IClock {
  constructor(private currentMs = 1_700_000_000_000) {}
  public advanceBy(ms: number): void {
    this.currentMs += ms;
  }
  public now(): Date {
    return new Date(this.currentMs);
  }
  public nowMs(): number {
    return this.currentMs;
  }
}

class FakeIdGenerator implements IIdGenerator {
  private counter = 0;
  public generateUuid(): string {
    this.counter += 1;
    const suffix = String(this.counter).padStart(12, '0');
    return `00000000-0000-4000-8000-${suffix}`;
  }
  public generateRoomCode(): string {
    this.counter += 1;
    return `RM${String(this.counter).padStart(4, '0')}`;
  }
  public generateRandomHex(byteLength: number): string {
    this.counter += 1;
    return `${String(this.counter).padStart(8, '0')}${'a'.repeat(Math.max(0, byteLength * 2 - 8))}`;
  }
}

class FakeUnitOfWork implements IUnitOfWork {
  public async run<TResult>(
    work: (transaction: TransactionContext) => Promise<TResult>,
  ): Promise<TResult> {
    const context = { __brand: 'TransactionContext' } as const;
    return work(context);
  }
}

class FakePasswordHasher implements IPasswordHasher {
  public async hash(plainPassword: string): Promise<string> {
    return `hashed:${plainPassword}`;
  }
  public async verify(passwordHash: string, plainPassword: string): Promise<boolean> {
    return passwordHash === `hashed:${plainPassword}`;
  }
}

class FakeTokenProvider implements ITokenProvider {
  public signAccessToken(payload: { userId: string; username: string }): string {
    return `access:${payload.userId}:${payload.username}`;
  }
  public verifyAccessToken(token: string) {
    const parts = token.split(':');
    return {
      sub: parts[1] ?? '',
      username: parts[2] ?? '',
      tokenType: 'access' as const,
    };
  }
  public hashOpaqueToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }
}

class InMemoryUserRepository implements IUserRepository {
  public readonly users = new Map<string, User>();

  public async findById(userId: string): Promise<User | null> {
    return this.users.get(userId) ?? null;
  }
  public async findByIdForUpdate(userId: string): Promise<User | null> {
    return this.users.get(userId) ?? null;
  }
  public async findByEmail(email: string): Promise<User | null> {
    const normalized = User.normalizeEmail(email);
    return [...this.users.values()].find((user) => user.email === normalized) ?? null;
  }
  public async findByUsername(username: string): Promise<User | null> {
    const normalized = User.normalizeUsername(username);
    return [...this.users.values()].find((user) => user.username === normalized) ?? null;
  }
  public async create(input: CreateUserInput): Promise<User> {
    const now = new Date();
    const user = new User({
      ...input,
      preferences: input.preferences ?? DEFAULT_USER_PREFERENCES,
      createdAt: now,
      updatedAt: now,
    });
    this.users.set(user.id, user);
    return user;
  }
  public async markEmailVerified(userId: string): Promise<void> {
    const existing = this.users.get(userId);
    if (existing) {
      this.users.set(userId, new User({ ...existing, isEmailVerified: true }));
    }
  }
  public async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    const existing = this.users.get(userId);
    if (existing) {
      this.users.set(userId, new User({ ...existing, passwordHash }));
    }
  }
  public async updatePreferences(
    userId: string,
    preferences: UpdateUserPreferencesInput,
  ): Promise<User> {
    const existing = this.users.get(userId);
    if (!existing) throw new Error('Not found');
    const updated = new User({
      ...existing,
      preferredTheme: preferences.preferredTheme ?? existing.preferredTheme,
      preferredIndicator: preferences.preferredIndicator ?? existing.preferredIndicator,
      preferences: preferences.preferences ?? existing.preferences,
    });
    this.users.set(userId, updated);
    return updated;
  }
}

class InMemoryCustomThemeRepository implements ICustomThemeRepository {
  public readonly themes = new Map<string, CustomTheme>();

  public async listByUser(userId: string): Promise<CustomTheme[]> {
    return [...this.themes.values()].filter((theme) => theme.userId === userId);
  }
  public async findByIdForUser(themeId: string, userId: string): Promise<CustomTheme | null> {
    const found = this.themes.get(themeId);
    return found && found.userId === userId ? found : null;
  }
  public async findByNameForUser(name: string, userId: string): Promise<CustomTheme | null> {
    const normalized = name.trim().toLowerCase();
    return (
      [...this.themes.values()].find(
        (theme) => theme.userId === userId && theme.name.toLowerCase() === normalized,
      ) ?? null
    );
  }
  public async countByUser(userId: string): Promise<number> {
    return (await this.listByUser(userId)).length;
  }
  public async create(input: {
    id: string;
    userId: string;
    name: string;
    palette: CustomThemePalette;
  }): Promise<CustomTheme> {
    const now = new Date();
    const theme: CustomTheme = { ...input, createdAt: now, updatedAt: now };
    this.themes.set(theme.id, theme);
    return theme;
  }
  public async update(input: {
    themeId: string;
    userId: string;
    name?: string;
    palette?: CustomThemePalette;
  }): Promise<CustomTheme | null> {
    const existing = await this.findByIdForUser(input.themeId, input.userId);
    if (!existing) return null;
    const updated: CustomTheme = {
      ...existing,
      name: input.name ?? existing.name,
      palette: input.palette ?? existing.palette,
      updatedAt: new Date(),
    };
    this.themes.set(updated.id, updated);
    return updated;
  }
  public async deleteForUser(themeId: string, userId: string): Promise<boolean> {
    const existing = await this.findByIdForUser(themeId, userId);
    if (!existing) return false;
    this.themes.delete(themeId);
    return true;
  }
}

class InMemoryTokenRepository implements ITokenRepository {
  public readonly refreshTokens: RefreshTokenRecord[] = [];
  public readonly emailTokens: OneTimeTokenRecord[] = [];
  public readonly resetTokens: OneTimeTokenRecord[] = [];

  public async createRefreshToken(
    record: Omit<RefreshTokenRecord, 'revokedAt' | 'replacedByTokenId' | 'createdAt'>,
  ): Promise<void> {
    this.refreshTokens.push({
      ...record,
      revokedAt: null,
      replacedByTokenId: null,
      createdAt: new Date(),
    });
  }
  public async findRefreshTokenByHash(tokenHash: string): Promise<RefreshTokenRecord | null> {
    return this.refreshTokens.find((token) => token.tokenHash === tokenHash) ?? null;
  }
  public async revokeRefreshToken(
    tokenId: string,
    revokedAt: Date,
    replacedByTokenId: string | null,
  ): Promise<void> {
    const found = this.refreshTokens.find((token) => token.id === tokenId);
    if (found) {
      found.revokedAt = revokedAt;
      found.replacedByTokenId = replacedByTokenId;
    }
  }
  public async revokeRefreshTokenFamily(familyId: string, revokedAt: Date): Promise<void> {
    for (const token of this.refreshTokens) {
      if (token.familyId === familyId && token.revokedAt === null) {
        token.revokedAt = revokedAt;
      }
    }
  }
  public async revokeAllUserRefreshTokens(userId: string, revokedAt: Date): Promise<void> {
    for (const token of this.refreshTokens) {
      if (token.userId === userId && token.revokedAt === null) {
        token.revokedAt = revokedAt;
      }
    }
  }
  public async createEmailVerificationToken(
    record: Omit<OneTimeTokenRecord, 'usedAt' | 'createdAt'>,
  ): Promise<void> {
    this.emailTokens.push({ ...record, usedAt: null, createdAt: new Date() });
  }
  public async findEmailVerificationByHash(tokenHash: string): Promise<OneTimeTokenRecord | null> {
    return this.emailTokens.find((token) => token.tokenHash === tokenHash) ?? null;
  }
  public async markEmailVerificationUsed(tokenId: string, usedAt: Date): Promise<void> {
    const found = this.emailTokens.find((token) => token.id === tokenId);
    if (found) found.usedAt = usedAt;
  }
  public async createPasswordResetToken(
    record: Omit<OneTimeTokenRecord, 'usedAt' | 'createdAt'>,
  ): Promise<void> {
    this.resetTokens.push({ ...record, usedAt: null, createdAt: new Date() });
  }
  public async findPasswordResetByHash(tokenHash: string): Promise<OneTimeTokenRecord | null> {
    return this.resetTokens.find((token) => token.tokenHash === tokenHash) ?? null;
  }
  public async markPasswordResetUsed(tokenId: string, usedAt: Date): Promise<void> {
    const found = this.resetTokens.find((token) => token.id === tokenId);
    if (found) found.usedAt = usedAt;
  }
}

class InMemoryGuestSessionRepository implements IGuestSessionRepository {
  public readonly sessions = new Map<string, GuestSession>();

  public async findById(sessionId: string): Promise<GuestSession | null> {
    return this.sessions.get(sessionId) ?? null;
  }
  public async create(session: Omit<GuestSession, 'createdAt'>): Promise<GuestSession> {
    const created: GuestSession = { ...session, createdAt: new Date() };
    this.sessions.set(created.id, created);
    return created;
  }
  public async touchAndExtend(
    sessionId: string,
    lastSeenAt: Date,
    expiresAt: Date,
  ): Promise<void> {
    const existing = this.sessions.get(sessionId);
    if (existing) {
      existing.lastSeenAt = lastSeenAt;
      existing.expiresAt = expiresAt;
    }
  }
  public async updateDisplayName(
    sessionId: string,
    displayName: string,
  ): Promise<GuestSession | null> {
    const existing = this.sessions.get(sessionId);
    if (!existing) return null;
    existing.displayName = displayName;
    return existing;
  }
}

class FakeEmailQueue implements IEmailQueue {
  public readonly jobs: EmailJobPayload[] = [];
  public async enqueue(job: EmailJobPayload): Promise<void> {
    this.jobs.push(job);
  }
}

describe('Auth use cases & guest session cookie lifecycle', () => {
  it('registers, verifies email, logs in, rotates refresh token, and revokes family on reuse', async () => {
    const userRepo = new InMemoryUserRepository();
    const tokenRepo = new InMemoryTokenRepository();
    const hasher = new FakePasswordHasher();
    const tokenProvider = new FakeTokenProvider();
    const emailQueue = new FakeEmailQueue();
    const unitOfWork = new FakeUnitOfWork();
    const clock = new FakeClock();
    const idGenerator = new FakeIdGenerator();

    const registerUseCase = new RegisterUseCase(
      userRepo,
      tokenRepo,
      hasher,
      tokenProvider,
      emailQueue,
      unitOfWork,
      clock,
      idGenerator,
    );
    const verifyEmailUseCase = new VerifyEmailUseCase(
      userRepo,
      tokenRepo,
      tokenProvider,
      unitOfWork,
      clock,
    );
    const loginUseCase = new LoginUseCase(
      userRepo,
      tokenRepo,
      hasher,
      tokenProvider,
      clock,
      idGenerator,
    );
    const refreshUseCase = new RefreshTokenUseCase(
      userRepo,
      tokenRepo,
      tokenProvider,
      unitOfWork,
      clock,
      idGenerator,
    );

    await registerUseCase.execute({
      username: 'PitMaster',
      email: 'Driver@Example.com',
      password: 'Password123!',
      appUrl: 'http://localhost:5173',
    });

    expect(emailQueue.jobs).toHaveLength(1);
    const verifyJob = emailQueue.jobs[0]!;
    expect(verifyJob.kind).toBe('verify_email');
    if (verifyJob.kind !== 'verify_email') throw new Error('Expected verify_email');

    await expect(
      loginUseCase.execute({
        email: 'driver@example.com',
        password: 'Password123!',
        refreshTokenTtlDays: 7,
      }),
    ).rejects.toThrow(AuthError);

    const rawVerifyToken = new URL(verifyJob.verificationLink).searchParams.get('token')!;
    await verifyEmailUseCase.execute({ rawToken: rawVerifyToken });

    const loginResult = await loginUseCase.execute({
      email: 'driver@example.com',
      password: 'Password123!',
      refreshTokenTtlDays: 7,
    });
    expect(loginResult.accessToken).toContain('access:');

    const rotated = await refreshUseCase.execute({
      rawRefreshToken: loginResult.rawRefreshToken,
      refreshTokenTtlDays: 7,
    });
    expect(rotated.rawRefreshToken).not.toBe(loginResult.rawRefreshToken);

    // Reusing the old refresh token triggers reuse detection and revokes the whole family
    await expect(
      refreshUseCase.execute({
        rawRefreshToken: loginResult.rawRefreshToken,
        refreshTokenTtlDays: 7,
      }),
    ).rejects.toThrow(TokenReuseDetectedError);

    expect(tokenRepo.refreshTokens.every((token) => token.revokedAt !== null)).toBe(true);
  });

  it('revokes all active refresh tokens when password is reset', async () => {
    const userRepo = new InMemoryUserRepository();
    const tokenRepo = new InMemoryTokenRepository();
    const hasher = new FakePasswordHasher();
    const tokenProvider = new FakeTokenProvider();
    const unitOfWork = new FakeUnitOfWork();
    const clock = new FakeClock();
    const idGenerator = new FakeIdGenerator();

    const user = await userRepo.create({
      id: idGenerator.generateUuid(),
      username: 'racer1',
      email: 'racer1@example.com',
      passwordHash: await hasher.hash('OldPass123!'),
      isEmailVerified: true,
      preferredTheme: 'serika-dark',
      preferredIndicator: 'percentage',
    });

    await tokenRepo.createRefreshToken({
      id: idGenerator.generateUuid(),
      userId: user.id,
      familyId: idGenerator.generateUuid(),
      tokenHash: tokenProvider.hashOpaqueToken('refresh-1'),
      expiresAt: new Date(clock.nowMs() + 60_000),
    });

    const rawResetToken = 'reset-token-raw-value';
    await tokenRepo.createPasswordResetToken({
      id: idGenerator.generateUuid(),
      userId: user.id,
      tokenHash: tokenProvider.hashOpaqueToken(rawResetToken),
      expiresAt: new Date(clock.nowMs() + 60_000),
    });

    const resetUseCase = new ResetPasswordUseCase(
      userRepo,
      tokenRepo,
      hasher,
      tokenProvider,
      unitOfWork,
      clock,
    );
    await resetUseCase.execute({ rawToken: rawResetToken, newPassword: 'NewPass456!' });

    const updatedUser = await userRepo.findById(user.id);
    expect(updatedUser?.passwordHash).toBe('hashed:NewPass456!');
    expect(tokenRepo.refreshTokens.every((token) => token.revokedAt !== null)).toBe(true);
  });

  it('keeps the same guest identity when cookie is intact and creates a new guest if cookie is lost', async () => {
    const guestRepo = new InMemoryGuestSessionRepository();
    const signer = new CookieSigner('secret-at-least-thirty-two-characters-long');
    const clock = new FakeClock();
    const idGenerator = new FakeIdGenerator();

    const resolveGuestUseCase = new ResolveGuestSessionUseCase(
      guestRepo,
      signer,
      clock,
      idGenerator,
    );

    const firstVisit = await resolveGuestUseCase.execute(undefined);
    expect(firstVisit.wasCreated).toBe(true);
    expect(firstVisit.guestSession.displayName).toMatch(/^Guest-\d{4}$/);

    const reloadVisit = await resolveGuestUseCase.execute(firstVisit.signedCookieValue);
    expect(reloadVisit.wasCreated).toBe(false);
    expect(reloadVisit.guestSession.id).toBe(firstVisit.guestSession.id);

    // Lost/cleared cookie or tampered cookie starts a brand new guest session
    const lostCookieVisit = await resolveGuestUseCase.execute(undefined);
    expect(lostCookieVisit.wasCreated).toBe(true);
    expect(lostCookieVisit.guestSession.id).not.toBe(firstVisit.guestSession.id);

    const tamperedCookieVisit = await resolveGuestUseCase.execute(`${firstVisit.guestSession.id}.badSig`);
    expect(tamperedCookieVisit.wasCreated).toBe(true);
    expect(tamperedCookieVisit.guestSession.id).not.toBe(firstVisit.guestSession.id);
  });

  it('creates custom themes up to 20, merges preferences, and resets active theme on deletion', async () => {
    const userRepo = new InMemoryUserRepository();
    const themeRepo = new InMemoryCustomThemeRepository();
    const unitOfWork = new FakeUnitOfWork();
    const idGenerator = new FakeIdGenerator();

    const user = await userRepo.create({
      id: idGenerator.generateUuid(),
      username: 'customuser',
      email: 'custom@example.com',
      passwordHash: 'hashed:pass',
      isEmailVerified: true,
      preferredTheme: 'stealth',
      preferredIndicator: 'percentage',
    });

    const createThemeUseCase = new CreateCustomThemeUseCase(
      userRepo,
      themeRepo,
      unitOfWork,
      idGenerator,
    );
    const updatePreferencesUseCase = new UpdatePreferencesUseCase(
      userRepo,
      themeRepo,
      unitOfWork,
    );
    const deleteThemeUseCase = new DeleteCustomThemeUseCase(userRepo, themeRepo, unitOfWork);

    const samplePalette: CustomThemePalette = {
      bg: '#000000',
      bgSubtle: '#0b0b0d',
      text: '#e4e4e7',
      subText: '#787882',
      accent: '#ff5500',
      accentText: '#09090b',
      error: '#ca4754',
      border: '#1c1c21',
      logo: '#22d3ee',
      isDark: true,
    };

    const createdTheme = await createThemeUseCase.execute({
      userId: user.id,
      name: 'Midnight Nitro',
      palette: samplePalette,
    });
    expect(createdTheme.palette.logo).toBe('#22d3ee');

    const updatedUser = await updatePreferencesUseCase.execute({
      userId: user.id,
      preferredTheme: createdTheme.id,
      preferences: { showLiveWpm: true },
    });
    expect(updatedUser.preferredTheme).toBe(createdTheme.id);
    expect(updatedUser.preferences.showLiveWpm).toBe(true);
    expect(updatedUser.preferences.smoothCaret).toBe('medium');

    const deleteResult = await deleteThemeUseCase.execute({
      themeId: createdTheme.id,
      userId: user.id,
    });
    expect(deleteResult.resetPreferredThemeTo).toBe('stealth');
    const afterDeleteUser = await userRepo.findById(user.id);
    expect(afterDeleteUser?.preferredTheme).toBe('stealth');
  });

  it('validates dev private LAN origins safely while blocking external origins', () => {
    const allowed = ['http://localhost:5173'];

    expect(isOriginAllowed('http://localhost:5173', allowed, false)).toBe(true);
    expect(isOriginAllowed('http://192.168.1.42:5173', allowed, false)).toBe(false);
    expect(isOriginAllowed('http://192.168.1.42:5173', allowed, true)).toBe(true);
    expect(isOriginAllowed('http://127.0.0.1:5173', allowed, true)).toBe(true);
    expect(isOriginAllowed('http://10.0.0.8:5173', allowed, true)).toBe(true);
    expect(isOriginAllowed('http://macbook.local:5173', allowed, true)).toBe(true);
    expect(isOriginAllowed('http://192.168.1.42:8080', allowed, true)).toBe(false);
    expect(isOriginAllowed('https://evil.com', allowed, true)).toBe(false);
    expect(isOriginAllowed('http://192.168.1.1.evil.com:5173', allowed, true)).toBe(false);
    expect(isOriginAllowed('http://8.8.8.8:5173', allowed, true)).toBe(false);
  });
});

