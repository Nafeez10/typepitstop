import { env } from './config/env';
import { createDatabase, pool } from './config/database';
import { createRedisClient } from './config/redis';
import { DrizzleUnitOfWork } from './db/DrizzleUnitOfWork';
import * as schema from './db/schema';
import { createQstashSignatureMiddleware } from './http/qstashSignature.middleware';
import { CryptoIdGenerator } from './infrastructure/CryptoIdGenerator';
import { SystemClock } from './infrastructure/SystemClock';
import { createAuthModule } from '../modules/auth/index';
import { createTypingModule } from '../modules/typing/index';
import { createRacesModule } from '../modules/races/index';

export const createContainer = () => {
  const database = createDatabase(schema);
  const redisClient = createRedisClient('main');
  const unitOfWork = new DrizzleUnitOfWork(database);
  const clock = new SystemClock();
  const idGenerator = new CryptoIdGenerator();
  const verifyQstashSignature = createQstashSignatureMiddleware();

  const authModule = createAuthModule({
    database,
    redisClient,
    unitOfWork,
    clock,
    idGenerator,
    env,
    verifyQstashSignature,
  });

  const typingModule = createTypingModule({
    database,
    redisClient,
    unitOfWork,
    clock,
    idGenerator,
    requireAuth: authModule.requireAuth,
    resolveHttpIdentity: authModule.resolveHttpIdentity,
  });

  const racesModule = createRacesModule({
    database,
    redisClient,
    unitOfWork,
    clock,
    idGenerator,
    env,
    requireCsrf: authModule.requireCsrf,
    resolveHttpIdentity: authModule.resolveHttpIdentity,
    verifyQstashSignature,
    resolveWsIdentity: authModule.resolveWsIdentity,
    generatePassageUseCase: typingModule.generatePassageUseCase,
    recordRaceResultUseCase: typingModule.recordRaceResultUseCase,
  });

  return {
    env,
    pool,
    redisClient,
    authModule,
    typingModule,
    racesModule,
  };
};

export type AppContainer = ReturnType<typeof createContainer>;
