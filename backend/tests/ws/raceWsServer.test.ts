import http from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { AdvanceCountdownUseCase } from '../../src/modules/races/application/AdvanceCountdownUseCase';
import { CreateRoomUseCase } from '../../src/modules/races/application/CreateRoomUseCase';
import { FinalizeCompletedRaceHelper } from '../../src/modules/races/application/FinalizeCompletedRaceHelper';
import { FinalizeGraceTimeoutUseCase } from '../../src/modules/races/application/FinalizeGraceTimeoutUseCase';
import { FinishRaceUseCase } from '../../src/modules/races/application/FinishRaceUseCase';
import { JoinRoomUseCase } from '../../src/modules/races/application/JoinRoomUseCase';
import { LeaveRoomUseCase } from '../../src/modules/races/application/LeaveRoomUseCase';
import { RequestRematchUseCase } from '../../src/modules/races/application/RequestRematchUseCase';
import { StartRaceUseCase } from '../../src/modules/races/application/StartRaceUseCase';
import { SubmitProgressUseCase } from '../../src/modules/races/application/SubmitProgressUseCase';
import { ToggleReadyUseCase } from '../../src/modules/races/application/ToggleReadyUseCase';
import type { IRaceRepository } from '../../src/modules/races/domain/ports/races.ports';
import { InMemoryRoomEventBus } from '../../src/modules/races/infrastructure/bus/RoomEventBus';
import {
  InProcessRacePersistRetryQueue,
  InProcessRaceTimerScheduler,
} from '../../src/modules/races/infrastructure/jobs/RaceJobs';
import { InMemoryRoomStore } from '../../src/modules/races/infrastructure/store/InMemoryRoomStore';
import { WsRoomSubscriptionManager } from '../../src/modules/races/presentation/ws/WsRoomSubscriptionManager';
import { WsServer } from '../../src/modules/races/presentation/ws/WsServer';
import { GeneratePassageUseCase } from '../../src/modules/typing/application/GeneratePassageUseCase';
import { RecordRaceResultUseCase } from '../../src/modules/typing/application/RecordRaceResultUseCase';
import { RandomWordsGenerator } from '../../src/modules/typing/domain/strategies/WordGenerator';
import { InMemoryPassageAttemptStore } from '../../src/modules/typing/infrastructure/cache/PassageAttemptStore';
import { InMemoryWsTicketStore } from '../../src/modules/auth/infrastructure/security/WsTicketStore';
import { SystemClock } from '../../src/shared/infrastructure/SystemClock';
import { CryptoIdGenerator } from '../../src/shared/infrastructure/CryptoIdGenerator';
import type { IUnitOfWork, TransactionContext } from '../../src/shared/domain/IUnitOfWork';

class NoopUnitOfWork implements IUnitOfWork {
  public async run<TResult>(
    work: (transaction: TransactionContext) => Promise<TResult>,
  ): Promise<TResult> {
    return work({ __brand: 'TransactionContext' } as const);
  }
}

const waitForJsonMessage = (
  socket: WebSocket,
  predicate: (message: Record<string, unknown>) => boolean,
  timeoutMs = 5000,
): Promise<Record<string, unknown>> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('message', listener);
      reject(new Error('Timed out waiting for WS message'));
    }, timeoutMs);

    const listener = (raw: Buffer) => {
      const parsed = JSON.parse(raw.toString('utf8')) as Record<string, unknown>;
      if (predicate(parsed)) {
        clearTimeout(timer);
        socket.off('message', listener);
        resolve(parsed);
      }
    };
    socket.on('message', listener);
  });

const connectWs = (url: string, origin: string): Promise<WebSocket> =>
  new Promise((resolve, reject) => {
    const client = new WebSocket(url, { headers: { origin } });
    client.once('open', () => resolve(client));
    client.once('error', reject);
  });

describe('WebSocket Race Server security & 4-player cap', () => {
  let server: http.Server;
  let wsServer: WsServer;
  let port = 0;
  const ticketStore = new InMemoryWsTicketStore();
  let roomCode = '';

  beforeAll(async () => {
    const clock = new SystemClock();
    const idGenerator = new CryptoIdGenerator();
    const unitOfWork = new NoopUnitOfWork();
    const roomStore = new InMemoryRoomStore(clock);
    const roomEventBus = new InMemoryRoomEventBus();
    const passageStore = new InMemoryPassageAttemptStore();

    const generatePassage = new GeneratePassageUseCase(
      new RandomWordsGenerator(['fast', 'type', 'pit', 'stop', 'track', 'speed']),
      new RandomWordsGenerator(['fast', 'type', 'pit', 'stop']),
      passageStore,
      clock,
      idGenerator,
    );

    const fakeRaceRepo: IRaceRepository = { saveCompletedRace: async () => undefined };
    const recordRaceResult = new RecordRaceResultUseCase(
      { insert: async () => ({} as never), listByUser: async () => ({ results: [], totalCount: 0 }) },
      {
        findOrCreateForUpdate: async () => ({} as never),
        findByUserId: async () => null,
        save: async () => undefined,
      },
      unitOfWork,
      clock,
      idGenerator,
    );

    const persistRetryQueue = new InProcessRacePersistRetryQueue(async () => undefined);
    const finalizeHelper = new FinalizeCompletedRaceHelper(
      roomEventBus,
      fakeRaceRepo,
      recordRaceResult,
      persistRetryQueue,
      unitOfWork,
    );
    const advanceCountdown = new AdvanceCountdownUseCase(roomStore, roomEventBus);
    const finalizeGrace = new FinalizeGraceTimeoutUseCase(roomStore, finalizeHelper);
    const timerScheduler = new InProcessRaceTimerScheduler({
      onCountdown: (code) => advanceCountdown.execute(code),
      onGraceTimeout: (code) => finalizeGrace.execute(code),
    });

    const createRoom = new CreateRoomUseCase(roomStore, idGenerator);
    const createdRoom = await createRoom.execute({
      identity: { kind: 'user', playerKey: 'user:1', userId: '1', displayName: 'Host' },
      mode: 'words',
      modeValue: 10,
      punctuation: false,
      numbers: false,
    });
    roomCode = createdRoom.roomCode;

    // Seed tickets for 5 players
    for (let index = 1; index <= 5; index += 1) {
      await ticketStore.issueTicket(
        `ticket-${index}`,
        { userId: String(index), username: `Player${index}` },
        60,
      );
    }

    server = http.createServer();
    const subscriptionManager = new WsRoomSubscriptionManager(roomEventBus, roomStore);

    wsServer = new WsServer({
      httpServer: server,
      allowedOrigins: ['http://localhost:5173'],
      resolveWsIdentity: async ({ ticket }) => {
        if (!ticket) return null;
        const payload = await ticketStore.consumeTicket(ticket);
        if (!payload) return null;
        return {
          identity: {
            kind: 'user',
            playerKey: `user:${payload.userId}`,
            userId: payload.userId,
            displayName: payload.username,
          },
        };
      },
      joinRoomUseCase: new JoinRoomUseCase(roomStore, roomEventBus),
      leaveRoomUseCase: new LeaveRoomUseCase(roomStore, roomEventBus),
      toggleReadyUseCase: new ToggleReadyUseCase(roomStore, roomEventBus),
      startRaceUseCase: new StartRaceUseCase(
        roomStore,
        roomEventBus,
        timerScheduler,
        generatePassage,
      ),
      submitProgressUseCase: new SubmitProgressUseCase(roomStore, roomEventBus),
      finishRaceUseCase: new FinishRaceUseCase(
        roomStore,
        roomEventBus,
        timerScheduler,
        finalizeHelper,
      ),
      requestRematchUseCase: new RequestRematchUseCase(roomStore, roomEventBus),
      subscriptionManager,
    });

    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          port = address.port;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await wsServer.closeAll();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('rejects disallowed Origin (CSWSH) and enforces single-use WS ticket', async () => {
    await expect(
      connectWs(`ws://127.0.0.1:${port}/ws?ticket=ticket-1`, 'https://evil.example'),
    ).rejects.toThrow();

    const firstClient = await connectWs(
      `ws://127.0.0.1:${port}/ws?ticket=ticket-1`,
      'http://localhost:5173',
    );
    // Replaying ticket-1 must fail
    await expect(
      connectWs(`ws://127.0.0.1:${port}/ws?ticket=ticket-1`, 'http://localhost:5173'),
    ).rejects.toThrow();

    firstClient.close();
  });

  it('allows up to 4 players in a room and rejects the 5th with ROOM_FULL', async () => {
    await ticketStore.issueTicket('t1', { userId: '1', username: 'P1' }, 60);
    await ticketStore.issueTicket('t2', { userId: '2', username: 'P2' }, 60);
    await ticketStore.issueTicket('t3', { userId: '3', username: 'P3' }, 60);
    await ticketStore.issueTicket('t4', { userId: '4', username: 'P4' }, 60);
    await ticketStore.issueTicket('t5', { userId: '5', username: 'P5' }, 60);

    const clients = await Promise.all([
      connectWs(`ws://127.0.0.1:${port}/ws?ticket=t1`, 'http://localhost:5173'),
      connectWs(`ws://127.0.0.1:${port}/ws?ticket=t2`, 'http://localhost:5173'),
      connectWs(`ws://127.0.0.1:${port}/ws?ticket=t3`, 'http://localhost:5173'),
      connectWs(`ws://127.0.0.1:${port}/ws?ticket=t4`, 'http://localhost:5173'),
      connectWs(`ws://127.0.0.1:${port}/ws?ticket=t5`, 'http://localhost:5173'),
    ]);

    for (let index = 0; index < 4; index += 1) {
      const joinedPromise = waitForJsonMessage(
        clients[index]!,
        (message) => message.type === 'ROOM_JOINED',
      );
      clients[index]!.send(JSON.stringify({ type: 'ROOM_JOIN', roomCode }));
      await joinedPromise;
    }

    const fifthErrorPromise = waitForJsonMessage(
      clients[4]!,
      (message) => message.type === 'WS_ERROR',
    );
    clients[4]!.send(JSON.stringify({ type: 'ROOM_JOIN', roomCode }));
    const fifthError = await fifthErrorPromise;
    expect(fifthError.code).toBe('ROOM_FULL');

    for (const client of clients) {
      client.close();
    }
  });
});
