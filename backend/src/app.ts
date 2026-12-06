import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { AppContainer } from './shared/container';
import { errorHandlerMiddleware } from './shared/http/errorHandler.middleware';
import { createHealthRouter } from './shared/http/health.routes';
import { httpLoggerMiddleware } from './shared/http/httpLogger.middleware';
import { requestIdMiddleware } from './shared/http/requestId.middleware';
import { isOriginAllowed } from './shared/security/originMatcher';

export const createApp = (container: AppContainer): Express => {
  const app = express();

  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(httpLoggerMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: (requestOrigin, callback) => {
        if (!requestOrigin) {
          callback(null, true);
          return;
        }
        const isAllowed = isOriginAllowed(
          requestOrigin,
          container.env.CORS_ORIGINS,
          container.env.NODE_ENV === 'development',
        );
        callback(isAllowed ? null : new Error('Origin not allowed by CORS'), isAllowed);
      },
      credentials: true,
    }),
  );

  app.use(
    express.json({
      limit: '128kb',
      verify: (request, _response, buffer) => {
        (request as express.Request).rawBody = buffer.toString('utf8');
      },
    }),
  );
  app.use(cookieParser());

  app.use(createHealthRouter(container.redisClient));
  app.use('/api/v1/auth', container.authModule.router);
  app.use('/api/v1/typing', container.typingModule.router);
  app.use('/api/v1/races', container.racesModule.router);

  app.use(errorHandlerMiddleware);

  return app;
};

