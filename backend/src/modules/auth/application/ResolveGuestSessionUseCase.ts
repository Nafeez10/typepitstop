import type { IClock } from '../../../shared/domain/IClock';
import type { IIdGenerator } from '../../../shared/domain/IIdGenerator';
import type { GuestSession } from '../domain/entities/AuthTokens';
import type { IGuestSessionRepository } from '../domain/ports/auth.ports';

export interface CookieSignerPort {
  sign(value: string): string;
  verify(signedValue: string): string | null;
}

export interface ResolveGuestSessionOutput {
  guestSession: GuestSession;
  signedCookieValue: string;
  wasCreated: boolean;
}

const GUEST_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export class ResolveGuestSessionUseCase {
  constructor(
    private readonly guestSessionRepository: IGuestSessionRepository,
    private readonly cookieSigner: CookieSignerPort,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  public async execute(rawCookieValue: string | undefined): Promise<ResolveGuestSessionOutput> {
    const now = this.clock.now();
    const extendedExpiresAt = new Date(this.clock.nowMs() + GUEST_SESSION_TTL_MS);

    if (rawCookieValue) {
      const verifiedSessionId = this.cookieSigner.verify(rawCookieValue);
      if (verifiedSessionId) {
        const existingSession = await this.guestSessionRepository.findById(verifiedSessionId);
        if (existingSession && existingSession.expiresAt > now) {
          await this.guestSessionRepository.touchAndExtend(
            existingSession.id,
            now,
            extendedExpiresAt,
          );
          return {
            guestSession: {
              ...existingSession,
              lastSeenAt: now,
              expiresAt: extendedExpiresAt,
            },
            signedCookieValue: rawCookieValue,
            wasCreated: false,
          };
        }
      }
    }

    const newGuestId = this.idGenerator.generateUuid();
    const numericSuffix = Math.abs(
      parseInt(newGuestId.replace(/-/g, '').slice(0, 6), 16) % 9000,
    ) + 1000;
    const displayName = `Driver-${numericSuffix}`;

    const createdSession = await this.guestSessionRepository.create({
      id: newGuestId,
      displayName,
      lastSeenAt: now,
      expiresAt: extendedExpiresAt,
    });

    return {
      guestSession: createdSession,
      signedCookieValue: this.cookieSigner.sign(createdSession.id),
      wasCreated: true,
    };
  }
}

