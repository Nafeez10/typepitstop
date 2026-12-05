import type { Redis } from 'ioredis';
import type { IWsTicketStore } from '../../domain/ports/auth.ports';

const TICKET_KEY_PREFIX = 'tp:ws_ticket:';

export class RedisWsTicketStore implements IWsTicketStore {
  constructor(private readonly redisClient: Redis) {}

  public async issueTicket(
    ticket: string,
    payload: { userId: string; username: string },
    ttlSeconds: number,
  ): Promise<void> {
    await this.redisClient.set(
      `${TICKET_KEY_PREFIX}${ticket}`,
      JSON.stringify(payload),
      'EX',
      ttlSeconds,
    );
  }

  public async consumeTicket(ticket: string): Promise<{ userId: string; username: string } | null> {
    const rawValue = await this.redisClient.getdel(`${TICKET_KEY_PREFIX}${ticket}`);
    if (!rawValue) {
      return null;
    }
    return JSON.parse(rawValue) as { userId: string; username: string };
  }
}

export class InMemoryWsTicketStore implements IWsTicketStore {
  private readonly tickets = new Map<
    string,
    { payload: { userId: string; username: string }; expiresAtMs: number }
  >();

  public async issueTicket(
    ticket: string,
    payload: { userId: string; username: string },
    ttlSeconds: number,
  ): Promise<void> {
    this.tickets.set(ticket, {
      payload,
      expiresAtMs: Date.now() + ttlSeconds * 1000,
    });
  }

  public async consumeTicket(ticket: string): Promise<{ userId: string; username: string } | null> {
    const entry = this.tickets.get(ticket);
    this.tickets.delete(ticket);
    if (!entry || entry.expiresAtMs <= Date.now()) {
      return null;
    }
    return entry.payload;
  }
}

