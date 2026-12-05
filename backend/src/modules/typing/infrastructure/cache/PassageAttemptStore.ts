import type { Redis } from 'ioredis';
import type { PassageAttempt } from '../../domain/entities/TypingResult';
import type { IPassageAttemptStore } from '../../domain/ports/typing.ports';

const PASSAGE_KEY_PREFIX = 'tp:passage_attempt:';

export class RedisPassageAttemptStore implements IPassageAttemptStore {
  constructor(private readonly redisClient: Redis) {}

  public async saveAttempt(
    token: string,
    attempt: PassageAttempt,
    ttlSeconds: number,
  ): Promise<void> {
    await this.redisClient.set(
      `${PASSAGE_KEY_PREFIX}${token}`,
      JSON.stringify(attempt),
      'EX',
      ttlSeconds,
    );
  }

  public async consumeAttempt(token: string): Promise<PassageAttempt | null> {
    const rawValue = await this.redisClient.getdel(`${PASSAGE_KEY_PREFIX}${token}`);
    if (!rawValue) {
      return null;
    }
    return JSON.parse(rawValue) as PassageAttempt;
  }
}

export class InMemoryPassageAttemptStore implements IPassageAttemptStore {
  private readonly attempts = new Map<
    string,
    { attempt: PassageAttempt; expiresAtMs: number }
  >();

  public async saveAttempt(
    token: string,
    attempt: PassageAttempt,
    ttlSeconds: number,
  ): Promise<void> {
    this.attempts.set(token, {
      attempt,
      expiresAtMs: Date.now() + ttlSeconds * 1000,
    });
  }

  public async consumeAttempt(token: string): Promise<PassageAttempt | null> {
    const entry = this.attempts.get(token);
    this.attempts.delete(token);
    if (!entry || entry.expiresAtMs <= Date.now()) {
      return null;
    }
    return entry.attempt;
  }
}

