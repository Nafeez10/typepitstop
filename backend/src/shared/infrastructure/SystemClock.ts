import type { IClock } from '../domain/IClock';

export class SystemClock implements IClock {
  public now(): Date {
    return new Date();
  }

  public nowMs(): number {
    return Date.now();
  }
}
