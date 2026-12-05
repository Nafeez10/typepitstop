import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import type { Redis } from 'ioredis';
import type { Request, Response } from 'express';

export interface CreateRateLimiterOptions {
  windowMs: number;
  limit: number;
  prefix: string;
  redisClient: Redis | null;
  keyGenerator?: (request: Request) => string;
}

export const createRateLimiter = (options: CreateRateLimiterOptions): RateLimitRequestHandler => {
  const { windowMs, limit, prefix, redisClient, keyGenerator } = options;

  const store = redisClient
    ? new RedisStore({
        prefix,
        sendCommand: async (...commandArguments: string[]) => {
          const [commandName, ...restArguments] = commandArguments;
          if (!commandName) {
            return '' as never;
          }
          return redisClient.call(commandName, ...restArguments) as never;
        },
      })
    : undefined;

  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    passOnStoreError: true,
    store,
    keyGenerator:
      keyGenerator ??
      ((request: Request) => request.ip || request.socket.remoteAddress || 'unknown'),
    handler: (request: Request, response: Response) => {
      response.status(429).json({
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests, please try again shortly.',
          requestId: request.requestId,
        },
      });
    },
  });
};

