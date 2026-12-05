import { and, count, desc, eq } from 'drizzle-orm';
import {
  resolveDatabaseExecutor,
  type AppDatabase,
} from '../../../../shared/db/DrizzleUnitOfWork';
import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import type { TypingMode, TypingResult } from '../../domain/entities/TypingResult';
import type {
  CreateTypingResultInput,
  ITypingResultRepository,
} from '../../domain/ports/typing.ports';
import { mapTypingResultRowToDomain } from './typing.mappers';
import { typingResults } from './typing.schema';

export class DrizzleTypingResultRepository implements ITypingResultRepository {
  constructor(private readonly database: AppDatabase) {}

  public async insert(
    input: CreateTypingResultInput,
    transaction?: TransactionContext,
  ): Promise<TypingResult> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    const rows = await executor
      .insert(typingResults)
      .values({
        id: input.id,
        userId: input.userId,
        raceId: input.raceId,
        mode: input.mode,
        modeValue: input.modeValue,
        punctuation: input.punctuation,
        numbers: input.numbers,
        wpm: input.wpm.toFixed(2),
        rawWpm: input.rawWpm.toFixed(2),
        accuracy: input.accuracy.toFixed(2),
        consistency: input.consistency.toFixed(2),
        charCorrect: input.charCorrect,
        charIncorrect: input.charIncorrect,
        charExtra: input.charExtra,
        charMissed: input.charMissed,
        durationMs: input.durationMs,
        wpmTimeline: input.wpmTimeline,
        isPersonalBest: input.isPersonalBest,
      })
      .returning();

    const insertedRow = rows[0];
    if (!insertedRow) {
      throw new Error('Failed to insert typing result');
    }
    return mapTypingResultRowToDomain(insertedRow);
  }

  public async listByUser(
    userId: string,
    options: { limit: number; offset: number; mode?: TypingMode },
  ): Promise<{ results: TypingResult[]; totalCount: number }> {
    const whereClause = options.mode
      ? and(eq(typingResults.userId, userId), eq(typingResults.mode, options.mode))
      : eq(typingResults.userId, userId);

    const [rows, countRows] = await Promise.all([
      this.database
        .select()
        .from(typingResults)
        .where(whereClause)
        .orderBy(desc(typingResults.createdAt))
        .limit(options.limit)
        .offset(options.offset),
      this.database.select({ total: count() }).from(typingResults).where(whereClause),
    ]);

    return {
      results: rows.map(mapTypingResultRowToDomain),
      totalCount: Number(countRows[0]?.total ?? 0),
    };
  }
}

