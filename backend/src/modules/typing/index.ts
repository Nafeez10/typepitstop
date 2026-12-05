import type { RequestHandler } from 'express';
import type { Redis } from 'ioredis';
import type { AppDatabase } from '../../shared/db/DrizzleUnitOfWork';
import type { IClock } from '../../shared/domain/IClock';
import type { IIdGenerator } from '../../shared/domain/IIdGenerator';
import type { IUnitOfWork } from '../../shared/domain/IUnitOfWork';
import { GeneratePassageUseCase } from './application/GeneratePassageUseCase';
import { GetTestHistoryUseCase } from './application/GetTestHistoryUseCase';
import { GetUserStatsUseCase } from './application/GetUserStatsUseCase';
import { RecordRaceResultUseCase } from './application/RecordRaceResultUseCase';
import { SubmitSoloResultUseCase } from './application/SubmitSoloResultUseCase';
import {
  ModifiersWordGenerator,
  QuoteGenerator,
  RandomWordsGenerator,
} from './domain/strategies/WordGenerator';
import {
  InMemoryPassageAttemptStore,
  RedisPassageAttemptStore,
} from './infrastructure/cache/PassageAttemptStore';
import { DrizzleStatsSummaryRepository } from './infrastructure/persistence/DrizzleStatsSummaryRepository';
import { DrizzleTypingResultRepository } from './infrastructure/persistence/DrizzleTypingResultRepository';
import { COMMON_ENGLISH_WORDS, CURATED_QUOTES } from './infrastructure/words/wordBank';
import { TypingController } from './presentation/typing.controller';
import { createTypingRouter } from './presentation/typing.routes';

export { calculateWpmMetrics, calculateConsistency } from './domain/rules/typingScoring';
export type { RecordRaceResultInput } from './application/RecordRaceResultUseCase';

export interface TypingModuleDeps {
  database: AppDatabase;
  redisClient: Redis | null;
  unitOfWork: IUnitOfWork;
  clock: IClock;
  idGenerator: IIdGenerator;
  requireAuth: RequestHandler;
  resolveHttpIdentity: RequestHandler;
}

export const createTypingModule = (deps: TypingModuleDeps) => {
  const typingResultRepository = new DrizzleTypingResultRepository(deps.database);
  const statsSummaryRepository = new DrizzleStatsSummaryRepository(deps.database);
  const passageAttemptStore = deps.redisClient
    ? new RedisPassageAttemptStore(deps.redisClient)
    : new InMemoryPassageAttemptStore();

  const randomWordGenerator = new ModifiersWordGenerator(
    new RandomWordsGenerator(COMMON_ENGLISH_WORDS),
  );
  const quoteGenerator = new ModifiersWordGenerator(new QuoteGenerator(CURATED_QUOTES));

  const generatePassageUseCase = new GeneratePassageUseCase(
    randomWordGenerator,
    quoteGenerator,
    passageAttemptStore,
    deps.clock,
    deps.idGenerator,
  );
  const submitSoloResultUseCase = new SubmitSoloResultUseCase(
    typingResultRepository,
    statsSummaryRepository,
    passageAttemptStore,
    deps.unitOfWork,
    deps.clock,
    deps.idGenerator,
  );
  const recordRaceResultUseCase = new RecordRaceResultUseCase(
    typingResultRepository,
    statsSummaryRepository,
    deps.unitOfWork,
    deps.clock,
    deps.idGenerator,
  );
  const getUserStatsUseCase = new GetUserStatsUseCase(statsSummaryRepository);
  const getTestHistoryUseCase = new GetTestHistoryUseCase(typingResultRepository);

  const controller = new TypingController({
    generatePassageUseCase,
    submitSoloResultUseCase,
    getUserStatsUseCase,
    getTestHistoryUseCase,
  });

  const router = createTypingRouter(controller, {
    requireAuth: deps.requireAuth,
    resolveHttpIdentity: deps.resolveHttpIdentity,
  });

  return {
    router,
    generatePassageUseCase,
    recordRaceResultUseCase,
  };
};

