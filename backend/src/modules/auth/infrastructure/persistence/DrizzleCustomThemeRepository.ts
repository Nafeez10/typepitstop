import { and, asc, count, eq, sql } from 'drizzle-orm';
import {
  resolveDatabaseExecutor,
  type AppDatabase,
} from '../../../../shared/db/DrizzleUnitOfWork';
import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import type { CustomTheme, CustomThemePalette } from '../../domain/entities/User';
import type { ICustomThemeRepository } from '../../domain/ports/auth.ports';
import { mapCustomThemeRowToDomain } from './auth.mappers';
import { userCustomThemes } from './auth.schema';

export class DrizzleCustomThemeRepository implements ICustomThemeRepository {
  constructor(private readonly database: AppDatabase) {}

  public async listByUser(
    userId: string,
    transaction?: TransactionContext,
  ): Promise<CustomTheme[]> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .select()
      .from(userCustomThemes)
      .where(eq(userCustomThemes.userId, userId))
      .orderBy(asc(userCustomThemes.createdAt));
    return rows.map(mapCustomThemeRowToDomain);
  }

  public async findByIdForUser(
    themeId: string,
    userId: string,
    transaction?: TransactionContext,
  ): Promise<CustomTheme | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .select()
      .from(userCustomThemes)
      .where(and(eq(userCustomThemes.id, themeId), eq(userCustomThemes.userId, userId)))
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapCustomThemeRowToDomain(firstRow) : null;
  }

  public async findByNameForUser(
    name: string,
    userId: string,
    transaction?: TransactionContext,
  ): Promise<CustomTheme | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const normalizedName = name.trim().toLowerCase();
    const rows = await executor
      .select()
      .from(userCustomThemes)
      .where(
        and(
          eq(userCustomThemes.userId, userId),
          eq(sql`LOWER(${userCustomThemes.name})`, normalizedName),
        ),
      )
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapCustomThemeRowToDomain(firstRow) : null;
  }

  public async countByUser(userId: string, transaction?: TransactionContext): Promise<number> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .select({ total: count() })
      .from(userCustomThemes)
      .where(eq(userCustomThemes.userId, userId));
    return Number(rows[0]?.total ?? 0);
  }

  public async create(
    input: { id: string; userId: string; name: string; palette: CustomThemePalette },
    transaction?: TransactionContext,
  ): Promise<CustomTheme> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .insert(userCustomThemes)
      .values({
        id: input.id,
        userId: input.userId,
        name: input.name.trim(),
        palette: input.palette,
      })
      .returning();
    const createdRow = rows[0];
    if (!createdRow) {
      throw new Error('Failed to insert custom theme');
    }
    return mapCustomThemeRowToDomain(createdRow);
  }

  public async update(
    input: { themeId: string; userId: string; name?: string; palette?: CustomThemePalette },
    transaction?: TransactionContext,
  ): Promise<CustomTheme | null> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .update(userCustomThemes)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.palette !== undefined ? { palette: input.palette } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(userCustomThemes.id, input.themeId), eq(userCustomThemes.userId, input.userId)))
      .returning();
    const updatedRow = rows[0];
    return updatedRow ? mapCustomThemeRowToDomain(updatedRow) : null;
  }

  public async deleteForUser(
    themeId: string,
    userId: string,
    transaction?: TransactionContext,
  ): Promise<boolean> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const deleted = await executor
      .delete(userCustomThemes)
      .where(and(eq(userCustomThemes.id, themeId), eq(userCustomThemes.userId, userId)))
      .returning({ id: userCustomThemes.id });
    return deleted.length > 0;
  }
}

