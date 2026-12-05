import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { IUnitOfWork, TransactionContext } from '../domain/IUnitOfWork';
import type * as schema from './schema';

export type AppDatabase = NodePgDatabase<typeof schema>;
export type DrizzleTransaction = Parameters<Parameters<AppDatabase['transaction']>[0]>[0];
export type DatabaseExecutor = AppDatabase | DrizzleTransaction;

const transactionMap = new WeakMap<TransactionContext, DrizzleTransaction>();

export const resolveDatabaseExecutor = (
  database: AppDatabase,
  transaction?: TransactionContext,
): DatabaseExecutor => {
  if (!transaction) {
    return database;
  }
  const drizzleTransaction = transactionMap.get(transaction);
  if (!drizzleTransaction) {
    throw new Error('Invalid or expired TransactionContext');
  }
  return drizzleTransaction;
};

export class DrizzleUnitOfWork implements IUnitOfWork {
  constructor(private readonly database: AppDatabase) {}

  public async run<TResult>(
    work: (transaction: TransactionContext) => Promise<TResult>,
  ): Promise<TResult> {
    return this.database.transaction(async (drizzleTransaction) => {
      const opaqueContext = { __brand: 'TransactionContext' } as const;
      transactionMap.set(opaqueContext, drizzleTransaction);
      try {
        return await work(opaqueContext);
      } finally {
        transactionMap.delete(opaqueContext);
      }
    });
  }
}
