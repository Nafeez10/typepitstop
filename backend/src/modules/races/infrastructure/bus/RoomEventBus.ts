import { EventEmitter } from 'node:events';
import type { Redis } from 'ioredis';
import { logger } from '../../../../shared/infrastructure/logger';
import type { IRoomEventBus, RoomFrame } from '../../domain/ports/races.ports';

export class InMemoryRoomEventBus implements IRoomEventBus {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(500);
  }

  public async publish(roomCode: string, frame: RoomFrame): Promise<void> {
    this.emitter.emit(this.channelName(roomCode), frame);
  }

  public subscribe(roomCode: string, onFrame: (frame: RoomFrame) => void): () => void {
    const channel = this.channelName(roomCode);
    this.emitter.on(channel, onFrame);
    return () => {
      this.emitter.off(channel, onFrame);
    };
  }

  private channelName(roomCode: string): string {
    return `room:${roomCode}`;
  }
}

export class RedisRoomEventBus implements IRoomEventBus {
  private readonly subscriberClient: Redis;
  private readonly localEmitter = new EventEmitter();
  private readonly activeChannels = new Map<string, number>();

  constructor(
    private readonly publisherClient: Redis,
    onReconnect?: (roomCodes: string[]) => void,
  ) {
    this.localEmitter.setMaxListeners(500);
    this.subscriberClient = publisherClient.duplicate();

    this.subscriberClient.on('message', (channel: string, rawMessage: string) => {
      try {
        const frame = JSON.parse(rawMessage) as RoomFrame;
        this.localEmitter.emit(channel, frame);
      } catch (error) {
        logger.error({ error, channel }, 'Failed to parse RedisRoomEventBus frame');
      }
    });

    this.subscriberClient.on('ready', () => {
      const channels = [...this.activeChannels.keys()];
      if (channels.length > 0) {
        void this.subscriberClient.subscribe(...channels).then(() => {
          const roomCodes = channels.map((channel) => channel.replace('tp:room:events:', ''));
          onReconnect?.(roomCodes);
        });
      }
    });
  }

  public async publish(roomCode: string, frame: RoomFrame): Promise<void> {
    await this.publisherClient.publish(this.channelName(roomCode), JSON.stringify(frame));
  }

  public subscribe(roomCode: string, onFrame: (frame: RoomFrame) => void): () => void {
    const channel = this.channelName(roomCode);
    const currentCount = this.activeChannels.get(channel) ?? 0;
    this.activeChannels.set(channel, currentCount + 1);
    this.localEmitter.on(channel, onFrame);

    if (currentCount === 0) {
      void this.subscriberClient.subscribe(channel);
    }

    return () => {
      this.localEmitter.off(channel, onFrame);
      const nextCount = (this.activeChannels.get(channel) ?? 1) - 1;
      if (nextCount <= 0) {
        this.activeChannels.delete(channel);
        void this.subscriberClient.unsubscribe(channel);
      } else {
        this.activeChannels.set(channel, nextCount);
      }
    };
  }

  public async close(): Promise<void> {
    await this.subscriberClient.quit();
  }

  private channelName(roomCode: string): string {
    return `tp:room:events:${roomCode}`;
  }
}

