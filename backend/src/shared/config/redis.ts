import { Redis } from 'ioredis';
import { env } from './env';
import { logger } from '../infrastructure/logger';

export const createRedisClient = (label = 'default'): Redis | null => {
  if (!env.REDIS_URL) {
    return null;
  }

  const isTlsConnection = env.REDIS_URL.startsWith('rediss://');
  const client = new Redis(env.REDIS_URL, {
    tls: isTlsConnection ? {} : undefined,
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    retryStrategy: (attemptNumber) => Math.min(attemptNumber * 200, 3_000),
  });

  client.on('error', (error) => {
    logger.error({ error, label }, 'Redis client error');
  });

  return client;
};
