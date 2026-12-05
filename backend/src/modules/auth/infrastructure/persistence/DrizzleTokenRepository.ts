import { and, eq, isNull } from 'drizzle-orm';
import {
  resolveDatabaseExecutor,
  type AppDatabase,
} from '../../../../shared/db/DrizzleUnitOfWork';
import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import type { OneTimeTokenRecord, RefreshTokenRecord } from '../../domain/entities/AuthTokens';
import type { ITokenRepository } from '../../domain/ports/auth.ports';
import { mapOneTimeTokenRowToDomain, mapRefreshTokenRowToDomain } from './auth.mappers';
import { emailVerificationTokens, passwordResetTokens, refreshTokens } from './auth.schema';

export class DrizzleTokenRepository implements ITokenRepository {
  constructor(private readonly database: AppDatabase) {}

  public async createRefreshToken(
    record: Omit<RefreshTokenRecord, 'revokedAt' | 'replacedByTokenId' | 'createdAt'>,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor.insert(refreshTokens).values({
      id: record.id,
      userId: record.userId,
      familyId: record.familyId,
      tokenHash: record.tokenHash,
      expiresAt: record.expiresAt,
    });
  }

  public async findRefreshTokenByHash(
    tokenHash: string,
    transaction?: TransactionContext,
  ): Promise<RefreshTokenRecord | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapRefreshTokenRowToDomain(firstRow) : null;
  }

  public async revokeRefreshToken(
    tokenId: string,
    revokedAt: Date,
    replacedByTokenId: string | null,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor
      .update(refreshTokens)
      .set({ revokedAt, replacedByTokenId })
      .where(eq(refreshTokens.id, tokenId));
  }

  public async revokeRefreshTokenFamily(
    familyId: string,
    revokedAt: Date,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor
      .update(refreshTokens)
      .set({ revokedAt })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
  }

  public async revokeAllUserRefreshTokens(
    userId: string,
    revokedAt: Date,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor
      .update(refreshTokens)
      .set({ revokedAt })
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
  }

  public async createEmailVerificationToken(
    record: Omit<OneTimeTokenRecord, 'usedAt' | 'createdAt'>,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor.insert(emailVerificationTokens).values({
      id: record.id,
      userId: record.userId,
      tokenHash: record.tokenHash,
      expiresAt: record.expiresAt,
    });
  }

  public async findEmailVerificationByHash(
    tokenHash: string,
    transaction?: TransactionContext,
  ): Promise<OneTimeTokenRecord | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .select()
      .from(emailVerificationTokens)
      .where(eq(emailVerificationTokens.tokenHash, tokenHash))
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapOneTimeTokenRowToDomain(firstRow) : null;
  }

  public async markEmailVerificationUsed(
    tokenId: string,
    usedAt: Date,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor
      .update(emailVerificationTokens)
      .set({ usedAt })
      .where(eq(emailVerificationTokens.id, tokenId));
  }

  public async createPasswordResetToken(
    record: Omit<OneTimeTokenRecord, 'usedAt' | 'createdAt'>,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor.insert(passwordResetTokens).values({
      id: record.id,
      userId: record.userId,
      tokenHash: record.tokenHash,
      expiresAt: record.expiresAt,
    });
  }

  public async findPasswordResetByHash(
    tokenHash: string,
    transaction?: TransactionContext,
  ): Promise<OneTimeTokenRecord | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.tokenHash, tokenHash))
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapOneTimeTokenRowToDomain(firstRow) : null;
  }

  public async markPasswordResetUsed(
    tokenId: string,
    usedAt: Date,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor
      .update(passwordResetTokens)
      .set({ usedAt })
      .where(eq(passwordResetTokens.id, tokenId));
  }
}

