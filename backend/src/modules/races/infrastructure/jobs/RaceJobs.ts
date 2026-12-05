import { Client as QStashClient } from '@upstash/qstash';
import { logger } from '../../../../shared/infrastructure/logger';
import type {
  CompletedRacePersistPayload,
  IRacePersistRetryQueue,
  IRaceTimerScheduler,
} from '../../domain/ports/races.ports';

export class QStashRaceTimerScheduler implements IRaceTimerScheduler {
  private readonly client: QStashClient;

  constructor(
    token: string,
    private readonly baseBackendUrl: string,
  ) {
    this.client = new QStashClient({ token });
  }

  public async scheduleCountdown(roomId: string, roomCode: string, delayMs: number): Promise<void> {
    const delaySeconds = Math.max(1, Math.ceil(delayMs / 1000));
    await this.client.publishJSON({
      url: `${this.baseBackendUrl.replace(/\/$/, '')}/api/v1/races/internal/jobs/countdown`,
      body: { roomId, roomCode },
      delay: delaySeconds,
      deduplicationId: `countdown-${roomId}`,
      retries: 3,
    });
  }

  public async scheduleGraceTimeout(
    roomId: string,
    roomCode: string,
    delayMs: number,
  ): Promise<void> {
    const delaySeconds = Math.max(1, Math.ceil(delayMs / 1000));
    await this.client.publishJSON({
      url: `${this.baseBackendUrl.replace(/\/$/, '')}/api/v1/races/internal/jobs/grace-timeout`,
      body: { roomId, roomCode },
      delay: delaySeconds,
      deduplicationId: `grace-${roomId}`,
      retries: 3,
    });
  }
}

export class InProcessRaceTimerScheduler implements IRaceTimerScheduler {
  private readonly activeTimers = new Set<NodeJS.Timeout>();

  constructor(
    private readonly handlers: {
      onCountdown: (roomCode: string) => Promise<void>;
      onGraceTimeout: (roomCode: string) => Promise<void>;
    },
  ) {}

  public async scheduleCountdown(
    _roomId: string,
    roomCode: string,
    delayMs: number,
  ): Promise<void> {
    const timer = setTimeout(() => {
      this.activeTimers.delete(timer);
      void this.handlers.onCountdown(roomCode).catch((error) => {
        logger.error({ error, roomCode }, 'InProcessRaceTimerScheduler countdown failed');
      });
    }, delayMs);
    this.activeTimers.add(timer);
  }

  public async scheduleGraceTimeout(
    _roomId: string,
    roomCode: string,
    delayMs: number,
  ): Promise<void> {
    const timer = setTimeout(() => {
      this.activeTimers.delete(timer);
      void this.handlers.onGraceTimeout(roomCode).catch((error) => {
        logger.error({ error, roomCode }, 'InProcessRaceTimerScheduler grace timeout failed');
      });
    }, delayMs);
    this.activeTimers.add(timer);
  }

  public clearAll(): void {
    for (const timer of this.activeTimers) {
      clearTimeout(timer);
    }
    this.activeTimers.clear();
  }
}

export class QStashRacePersistRetryQueue implements IRacePersistRetryQueue {
  private readonly client: QStashClient;

  constructor(
    token: string,
    private readonly baseBackendUrl: string,
  ) {
    this.client = new QStashClient({ token });
  }

  public async enqueue(payload: CompletedRacePersistPayload): Promise<void> {
    await this.client.publishJSON({
      url: `${this.baseBackendUrl.replace(/\/$/, '')}/api/v1/races/internal/jobs/persist-race`,
      body: payload,
      delay: 10,
      retries: 5,
    });
  }
}

export class InProcessRacePersistRetryQueue implements IRacePersistRetryQueue {
  constructor(
    private readonly onRetry: (payload: CompletedRacePersistPayload) => Promise<void>,
  ) {}

  public async enqueue(payload: CompletedRacePersistPayload): Promise<void> {
    const timer = setTimeout(() => {
      void this.onRetry(payload).catch((error) => {
        logger.error({ error, raceId: payload.raceId }, 'InProcessRacePersistRetryQueue failed');
      });
    }, 3_000);
    timer.unref();
  }
}

