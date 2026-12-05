import { eq, sql } from 'drizzle-orm';
import {
  resolveDatabaseExecutor,
  type AppDatabase,
} from '../../../../shared/db/DrizzleUnitOfWork';
import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import { NotFoundError } from '../../../../shared/domain/AppError';
import { User } from '../../domain/entities/User';
import type {
  CreateUserInput,
  IUserRepository,
  UpdateUserPreferencesInput,
} from '../../domain/ports/auth.ports';
import { mapUserRowToDomain } from './auth.mappers';
import { users } from './auth.schema';

export class DrizzleUserRepository implements IUserRepository {
  constructor(private readonly database: AppDatabase) {}

  public async findById(userId: string, transaction?: TransactionContext): Promise<User | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor.select().from(users).where(eq(users.id, userId)).limit(1);
    const firstRow = rows[0];
    return firstRow ? mapUserRowToDomain(firstRow) : null;
  }

  public async findByIdForUpdate(
    userId: string,
    transaction: TransactionContext,
  ): Promise<User | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .for('update')
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapUserRowToDomain(firstRow) : null;
  }

  public async findByEmail(email: string, transaction?: TransactionContext): Promise<User | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const normalizedEmail = User.normalizeEmail(email);
    const rows = await executor
      .select()
      .from(users)
      .where(eq(sql`LOWER(${users.email})`, normalizedEmail))
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapUserRowToDomain(firstRow) : null;
  }

  public async findByUsername(
    username: string,
    transaction?: TransactionContext,
  ): Promise<User | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const normalizedUsername = User.normalizeUsername(username);
    const rows = await executor
      .select()
      .from(users)
      .where(eq(sql`LOWER(${users.username})`, normalizedUsername))
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapUserRowToDomain(firstRow) : null;
  }

  public async create(input: CreateUserInput, transaction?: TransactionContext): Promise<User> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .insert(users)
      .values({
        id: input.id,
        username: User.normalizeUsername(input.username),
        email: User.normalizeEmail(input.email),
        passwordHash: input.passwordHash,
        isEmailVerified: input.isEmailVerified,
        preferredTheme: input.preferredTheme,
        preferredIndicator: input.preferredIndicator,
        ...(input.preferences !== undefined ? { preferences: input.preferences } : {}),
      })
      .returning();

    const createdRow = rows[0];
    if (!createdRow) {
      throw new Error('Failed to insert user record');
    }
    return mapUserRowToDomain(createdRow);
  }

  public async markEmailVerified(userId: string, transaction?: TransactionContext): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor
      .update(users)
      .set({ isEmailVerified: true, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  public async updatePasswordHash(
    userId: string,
    passwordHash: string,
    transaction?: TransactionContext,
  ): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  }

  public async updatePreferences(
    userId: string,
    preferences: UpdateUserPreferencesInput,
    transaction?: TransactionContext,
  ): Promise<User> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .update(users)
      .set({
        ...(preferences.preferredTheme !== undefined
          ? { preferredTheme: preferences.preferredTheme }
          : {}),
        ...(preferences.preferredIndicator !== undefined
          ? { preferredIndicator: preferences.preferredIndicator }
          : {}),
        ...(preferences.preferences !== undefined
          ? { preferences: preferences.preferences }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    const updatedRow = rows[0];
    if (!updatedRow) {
      throw new NotFoundError('User not found', 'USER_NOT_FOUND');
    }
    return mapUserRowToDomain(updatedRow);
  }
}

