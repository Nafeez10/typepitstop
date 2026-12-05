import { pinoHttp } from 'pino-http';
import type { IncomingMessage } from 'node:http';
import type { Request } from 'express';
import { logger } from '../infrastructure/logger';

export const httpLoggerMiddleware = pinoHttp({
  logger,
  genReqId: (request: IncomingMessage) => (request as Request).requestId,
  customProps: (request: IncomingMessage) => ({
    requestId: (request as Request).requestId,
  }),
  autoLogging: {
    ignore: (request: IncomingMessage) => request.url === '/health',
  },
});
