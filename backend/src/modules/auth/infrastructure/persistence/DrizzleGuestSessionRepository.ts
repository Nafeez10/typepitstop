import { eq } from 'drizzle-orm';
import type { AppDatabase } from '../../../../shared/db/DrizzleUnitOfWork';
import type { GuestSession } from '../../domain/entities/AuthTokens';
import type { IGuestSessionRepository } from '../../domain/ports/auth.ports';
import { mapGuestSessionRowToDomain } from './auth.mappers';
import { guestSessions } from './auth.schema';

export class DrizzleGuestSessionRepository implements IGuestSessionRepository {
  constructor(private readonly database: AppDatabase) {}

  public async findById(sessionId: string): Promise<GuestSession | null> {
    const rows = await this.database
      .select()
      .from(guestSessions)
      .where(eq(guestSessions.id, sessionId))
      .limit(1);
    const firstRow = rows[0];
    return firstRow ? mapGuestSessionRowToDomain(firstRow) : null;
  }

  public async create(session: Omit<GuestSession, 'createdAt'>): Promise<GuestSession> {
    const rows = await this.database
      .insert(guestSessions)
      .values({
        id: session.id,
        displayName: session.displayName,
        lastSeenAt: session.lastSeenAt,
        expiresAt: session.expiresAt,
      })
      .returning();

    const createdRow = rows[0];
    if (!createdRow) {
      throw new Error('Failed to create guest session');
    }
    return mapGuestSessionRowToDomain(createdRow);
  }

  public async touchAndExtend(
    sessionId: string,
    lastSeenAt: Date,
    expiresAt: Date,
  ): Promise<void> {
    await this.database
      .update(guestSessions)
      .set({ lastSeenAt, expiresAt })
      .where(eq(guestSessions.id, sessionId));
  }

  public async updateDisplayName(
    sessionId: string,
    displayName: string,
  ): Promise<GuestSession | null> {
    const rows = await this.database
      .update(guestSessions)
      .set({ displayName })
      .where(eq(guestSessions.id, sessionId))
      .returning();
    const updatedRow = rows[0];
    return updatedRow ? mapGuestSessionRowToDomain(updatedRow) : null;
  }
}

