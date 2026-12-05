import { Pool, type PoolConfig } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { env } from './env';

const buildPoolConfig = (): PoolConfig => {
  const usesSsl =
    env.DATABASE_URL.includes('sslmode=require') ||
    env.DATABASE_URL.includes('prisma.io') ||
    env.NODE_ENV === 'production';

  return {
    connectionString: env.DATABASE_URL,
    max: 15,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: usesSsl ? { rejectUnauthorized: false } : undefined,
  };
};

export const pool = new Pool(buildPoolConfig());

export const createDatabase = <TSchema extends Record<string, unknown>>(schema: TSchema) =>
  drizzle(pool, { schema });

export const checkDatabaseHealth = async (): Promise<boolean> => {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
};
