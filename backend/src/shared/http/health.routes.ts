import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import type { Redis } from 'ioredis';
import { checkDatabaseHealth } from '../config/database';
import { env } from '../config/env';
import { metricsRegistry } from '../infrastructure/metrics';

const verifyConstantTimeToken = (providedToken: string, expectedToken: string): boolean => {
  const providedBuffer = Buffer.from(providedToken, 'utf8');
  const expectedBuffer = Buffer.from(expectedToken, 'utf8');
  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuffer, expectedBuffer);
};

export const createHealthRouter = (redisClient: Redis | null): Router => {
  const router = Router();

  router.get('/health', (_request: Request, response: Response) => {
    response.status(200).json({
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  router.get('/ready', async (_request: Request, response: Response) => {
    const databaseHealthy = await checkDatabaseHealth();
    let redisHealthy = true;

    if (redisClient) {
      try {
        const pong = await redisClient.ping();
        redisHealthy = pong === 'PONG';
      } catch {
        redisHealthy = false;
      }
    }

    const isReady = databaseHealthy && redisHealthy;
    response.status(isReady ? 200 : 503).json({
      status: isReady ? 'ready' : 'degraded',
      checks: {
        postgres: databaseHealthy ? 'up' : 'down',
        redis: redisClient ? (redisHealthy ? 'up' : 'down') : 'not_configured',
      },
    });
  });

  router.get('/metrics', async (request: Request, response: Response) => {
    if (!env.METRICS_TOKEN) {
      response.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found' } });
      return;
    }

    const authHeader = request.header('authorization') ?? '';
    const bearerPrefix = 'Bearer ';
    const providedToken = authHeader.startsWith(bearerPrefix)
      ? authHeader.slice(bearerPrefix.length).trim()
      : '';

    if (!providedToken || !verifyConstantTimeToken(providedToken, env.METRICS_TOKEN)) {
      response.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } });
      return;
    }

    response.setHeader('Content-Type', metricsRegistry.contentType);
    const serializedMetrics = await metricsRegistry.metrics();
    response.status(200).send(serializedMetrics);
  });

  return router;
};
