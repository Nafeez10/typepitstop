import { eq, sql } from 'drizzle-orm';
import {
  resolveDatabaseExecutor,
  type AppDatabase,
} from '../../../../shared/db/DrizzleUnitOfWork';
import type { TransactionContext } from '../../../../shared/domain/IUnitOfWork';
import type { UserStatsSummary } from '../../domain/entities/TypingResult';
import type { IStatsSummaryRepository } from '../../domain/ports/typing.ports';
import { mapStatsSummaryRowToDomain } from './typing.mappers';
import { userStatsSummary } from './typing.schema';

export class DrizzleStatsSummaryRepository implements IStatsSummaryRepository {
  constructor(private readonly database: AppDatabase) {}

  public async findOrCreateForUpdate(
    userId: string,
    transaction: TransactionContext,
  ): Promise<UserStatsSummary> {
    const executor = resolveDatabaseExecutor(this.database, transaction);

    await executor
      .insert(userStatsSummary)
      .values({ userId })
      .onConflictDoNothing({ target: userStatsSummary.userId });

    const lockedResult = await executor.execute(
      sql`SELECT * FROM user_stats_summary WHERE user_id = ${userId} FOR UPDATE`,
    );

    const row = lockedResult.rows[0] as
      | {
          user_id: string;
          tests_started: number;
          tests_completed: number;
          races_played: number;
          races_won: number;
          total_time_typing_ms: string | number;
          avg_wpm: string;
          best_wpm: string;
          avg_accuracy: string;
          personal_bests: UserStatsSummary['personalBests'];
          updated_at: Date;
        }
      | undefined;

    if (!row) {
      throw new Error('Failed to lock or initialize user_stats_summary');
    }

    return {
      userId: row.user_id,
      testsStarted: Number(row.tests_started),
      testsCompleted: Number(row.tests_completed),
      racesPlayed: Number(row.races_played),
      racesWon: Number(row.races_won),
      totalTimeTypingMs: Number(row.total_time_typing_ms),
      avgWpm: Number(row.avg_wpm),
      bestWpm: Number(row.best_wpm),
      avgAccuracy: Number(row.avg_accuracy),
      personalBests: row.personal_bests ?? {},
      updatedAt: new Date(row.updated_at),
    };
  }

  public async findByUserId(userId: string): Promise<UserStatsSummary | null> {
    const rows = await this.database
      .select()
      .from(userStatsSummary)
      .where(eq(userStatsSummary.userId, userId))
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapStatsSummaryRowToDomain(firstRow) : null;
  }

  public async save(summary: UserStatsSummary, transaction: TransactionContext): Promise<void> {
    const executor = resolveDatabaseExecutor(this.database, transaction);
    await executor
      .update(userStatsSummary)
      .set({
        testsStarted: summary.testsStarted,
        testsCompleted: summary.testsCompleted,
        racesPlayed: summary.racesPlayed,
        racesWon: summary.racesWon,
        totalTimeTypingMs: summary.totalTimeTypingMs,
        avgWpm: summary.avgWpm.toFixed(2),
        bestWpm: summary.bestWpm.toFixed(2),
        avgAccuracy: summary.avgAccuracy.toFixed(2),
        personalBests: summary.personalBests,
        updatedAt: summary.updatedAt,
      })
      .where(eq(userStatsSummary.userId, summary.userId));
  }
}

