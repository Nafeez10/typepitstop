import path from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { createDatabase, pool } from '../config/database';
import * as schema from './schema';
import { logger } from '../infrastructure/logger';

const runMigrations = async (): Promise<void> => {
  const database = createDatabase(schema);
  const migrationsFolder = path.resolve(__dirname, 'migrations');

  logger.info({ migrationsFolder }, 'Running PostgreSQL migrations');
  await migrate(database, { migrationsFolder });
  logger.info('PostgreSQL migrations completed');
};

runMigrations()
  .catch((error) => {
    logger.error({ error }, 'PostgreSQL migration failed');
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });

