import type { Server as HttpServer } from 'node:http';
import type { RequestHandler } from 'express';
import type { Redis } from 'ioredis';
import type { AppEnv } from '../../shared/config/env';
import type { AppDatabase } from '../../shared/db/DrizzleUnitOfWork';
import type { IClock } from '../../shared/domain/IClock';
import type { IIdGenerator } from '../../shared/domain/IIdGenerator';
import type { IUnitOfWork } from '../../shared/domain/IUnitOfWork';
import type { PlayerIdentity } from '../auth/index';
import type { GeneratePassageUseCase } from '../typing/application/GeneratePassageUseCase';
import type { RecordRaceResultUseCase } from '../typing/application/RecordRaceResultUseCase';
import { AdvanceCountdownUseCase } from './application/AdvanceCountdownUseCase';
import { CreateRoomUseCase } from './application/CreateRoomUseCase';
import { FinalizeCompletedRaceHelper } from './application/FinalizeCompletedRaceHelper';
import { FinalizeGraceTimeoutUseCase } from './application/FinalizeGraceTimeoutUseCase';
import { FinishRaceUseCase } from './application/FinishRaceUseCase';
import { JoinRoomUseCase } from './application/JoinRoomUseCase';
import { LeaveRoomUseCase } from './application/LeaveRoomUseCase';
import { RequestRematchUseCase } from './application/RequestRematchUseCase';
import { RetryPersistRaceUseCase } from './application/RetryPersistRaceUseCase';
import { StartRaceUseCase } from './application/StartRaceUseCase';
import { SubmitProgressUseCase } from './application/SubmitProgressUseCase';
import { ToggleReadyUseCase } from './application/ToggleReadyUseCase';
import { InMemoryRoomEventBus } from './infrastructure/bus/RoomEventBus';
import {
  InProcessRacePersistRetryQueue,
  InProcessRaceTimerScheduler,
  QStashRacePersistRetryQueue,
  QStashRaceTimerScheduler,
} from './infrastructure/jobs/RaceJobs';
import { DrizzleRaceRepository } from './infrastructure/persistence/DrizzleRaceRepository';
import { InMemoryRoomStore } from './infrastructure/store/InMemoryRoomStore';
import { RedisRoomStore } from './infrastructure/store/RedisRoomStore';
import { RacesController } from './presentation/http/races.controller';
import { createRacesRouter } from './presentation/http/races.routes';
import { WsRoomSubscriptionManager } from './presentation/ws/WsRoomSubscriptionManager';
import { WsServer } from './presentation/ws/WsServer';

export interface RacesModuleDeps {
  database: AppDatabase;
  redisClient: Redis | null;
  unitOfWork: IUnitOfWork;
  clock: IClock;
  idGenerator: IIdGenerator;
  env: AppEnv;
  requireCsrf: RequestHandler;
  resolveHttpIdentity: RequestHandler;
  verifyQstashSignature: RequestHandler;
  resolveWsIdentity: (params: {
    ticket: string | null;
    cookieHeader: string | undefined;
  }) => Promise<{ identity: PlayerIdentity; setGuestCookieHeader?: string } | null>;
  generatePassageUseCase: GeneratePassageUseCase;
  recordRaceResultUseCase: RecordRaceResultUseCase;
}

export const createRacesModule = (deps: RacesModuleDeps) => {
  const roomStore = deps.redisClient
    ? new RedisRoomStore(deps.redisClient)
    : new InMemoryRoomStore(deps.clock);

  // Single-instance Render uses InMemoryRoomEventBus to avoid Upstash Pub/Sub command burn
  const roomEventBus = new InMemoryRoomEventBus();
  const raceRepository = new DrizzleRaceRepository(deps.database);

  const advanceCountdownUseCase = new AdvanceCountdownUseCase(roomStore, roomEventBus);

  let retryPersistRaceUseCase: RetryPersistRaceUseCase | null = null;
  const inProcessPersistRetryQueue = new InProcessRacePersistRetryQueue(async (payload) => {
    if (retryPersistRaceUseCase) {
      await retryPersistRaceUseCase.execute(payload);
    }
  });

  const useQStash = Boolean(deps.env.QSTASH_TOKEN && deps.env.BACKEND_PUBLIC_URL);
  const persistRetryQueue = useQStash
    ? new QStashRacePersistRetryQueue(deps.env.QSTASH_TOKEN, deps.env.BACKEND_PUBLIC_URL ?? '')
    : inProcessPersistRetryQueue;

  const finalizeHelper = new FinalizeCompletedRaceHelper(
    roomEventBus,
    raceRepository,
    deps.recordRaceResultUseCase,
    persistRetryQueue,
    deps.unitOfWork,
  );
  retryPersistRaceUseCase = new RetryPersistRaceUseCase(finalizeHelper);

  const finalizeGraceTimeoutUseCase = new FinalizeGraceTimeoutUseCase(roomStore, finalizeHelper);

  const inProcessTimerScheduler = new InProcessRaceTimerScheduler({
    onCountdown: (roomCode) => advanceCountdownUseCase.execute(roomCode),
    onGraceTimeout: (roomCode) => finalizeGraceTimeoutUseCase.execute(roomCode),
  });

  const timerScheduler = useQStash
    ? new QStashRaceTimerScheduler(deps.env.QSTASH_TOKEN, deps.env.BACKEND_PUBLIC_URL ?? '')
    : inProcessTimerScheduler;

  const createRoomUseCase = new CreateRoomUseCase(roomStore, deps.idGenerator);
  const joinRoomUseCase = new JoinRoomUseCase(roomStore, roomEventBus);
  const leaveRoomUseCase = new LeaveRoomUseCase(roomStore, roomEventBus);
  const toggleReadyUseCase = new ToggleReadyUseCase(roomStore, roomEventBus);
  const startRaceUseCase = new StartRaceUseCase(
    roomStore,
    roomEventBus,
    timerScheduler,
    deps.generatePassageUseCase,
  );
  const submitProgressUseCase = new SubmitProgressUseCase(roomStore, roomEventBus);
  const finishRaceUseCase = new FinishRaceUseCase(
    roomStore,
    roomEventBus,
    timerScheduler,
    finalizeHelper,
  );
  const requestRematchUseCase = new RequestRematchUseCase(roomStore, roomEventBus);

  const controller = new RacesController({
    createRoomUseCase,
    advanceCountdownUseCase,
    finalizeGraceTimeoutUseCase,
    retryPersistRaceUseCase,
    roomStore,
  });

  const router = createRacesRouter(controller, {
    requireCsrf: deps.requireCsrf,
    resolveHttpIdentity: deps.resolveHttpIdentity,
    verifyQstashSignature: deps.verifyQstashSignature,
  });

  const subscriptionManager = new WsRoomSubscriptionManager(roomEventBus, roomStore);

  const attachWebSocketServer = (httpServer: HttpServer): WsServer =>
    new WsServer({
      httpServer,
      allowedOrigins: deps.env.CORS_ORIGINS,
      allowDevPrivateOrigins: deps.env.NODE_ENV === 'development',
      resolveWsIdentity: deps.resolveWsIdentity,
      joinRoomUseCase,
      leaveRoomUseCase,
      toggleReadyUseCase,
      startRaceUseCase,
      submitProgressUseCase,
      finishRaceUseCase,
      requestRematchUseCase,
      subscriptionManager,
    });

  return {
    router,
    attachWebSocketServer,
    clearInProcessTimers: () => inProcessTimerScheduler.clearAll(),
  };
};

