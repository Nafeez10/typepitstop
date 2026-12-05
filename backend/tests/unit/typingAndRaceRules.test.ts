import { describe, expect, it } from 'vitest';
import { buildInitialPlayer } from '../../src/modules/races/application/CreateRoomUseCase';
import type { RaceRoom } from '../../src/modules/races/domain/entities/RaceRoom';
import { rankRacePlayers } from '../../src/modules/races/domain/rules/raceRanking';
import { InMemoryRoomStore } from '../../src/modules/races/infrastructure/store/InMemoryRoomStore';
import { validateSoloSubmission } from '../../src/modules/typing/domain/rules/antiCheat';
import {
  calculateConsistency,
  calculateWpmMetrics,
} from '../../src/modules/typing/domain/rules/typingScoring';
import { RoomError, ValidationError } from '../../src/shared/domain/AppError';
import type { IClock } from '../../shared/domain/IClock';

class MutableClock implements IClock {
  constructor(private currentMs = 1_700_000_000_000) {}
  public advanceBy(ms: number): void {
    this.currentMs += ms;
  }
  public now(): Date {
    return new Date(this.currentMs);
  }
  public nowMs(): number {
    return this.currentMs;
  }
}

describe('Typing scoring, solo anti-cheat & race room domain rules', () => {
  it('computes Monkeytype-compatible net WPM, raw WPM, accuracy, and consistency', () => {
    const metrics = calculateWpmMetrics({
      charCorrect: 250,
      charIncorrect: 10,
      charExtra: 5,
      durationMs: 30_000,
    });

    expect(metrics.wpm).toBe(100);
    expect(metrics.rawWpm).toBe(106);
    expect(metrics.accuracy).toBeCloseTo(94.34, 2);

    const consistency = calculateConsistency([
      { second: 1, wpm: 100, rawWpm: 100, errors: 0 },
      { second: 2, wpm: 100, rawWpm: 100, errors: 0 },
    ]);
    expect(consistency).toBe(100);
  });

  it('rejects impossible WPM or duration tampering in solo anti-cheat', () => {
    const attempt = {
      attemptId: 'att-1',
      userId: 'user-1',
      mode: 'words' as const,
      modeValue: 25,
      punctuation: false,
      numbers: false,
      wordCount: 25,
      expectedChars: 120,
      issuedAtMs: 1_000_000,
    };

    expect(() =>
      validateSoloSubmission({
        attempt,
        durationMs: 10_000,
        wpm: 350,
        charCorrect: 120,
        charIncorrect: 0,
        charExtra: 0,
        charMissed: 0,
        nowMs: 1_011_000,
      }),
    ).toThrow(ValidationError);

    expect(() =>
      validateSoloSubmission({
        attempt,
        durationMs: 10_000,
        wpm: 120,
        charCorrect: 100,
        charIncorrect: 0,
        charExtra: 0,
        charMissed: 0,
        nowMs: 1_002_000,
      }),
    ).toThrow(ValidationError);
  });

  it('enforces max 4 players per room, migrates host on leave, and crowns highest WPM winner', async () => {
    const clock = new MutableClock();
    const roomStore = new InMemoryRoomStore(clock);

    const host = buildInitialPlayer(
      { kind: 'user', playerKey: 'user:1', userId: '1', displayName: 'HostOne' },
      0,
      true,
    );
    const initialRoom: RaceRoom = {
      id: '11111111-1111-4111-8111-111111111111',
      roomCode: 'PIT123',
      mode: 'words',
      modeValue: 3,
      punctuation: false,
      numbers: false,
      status: 'WAITING',
      hostPlayerKey: host.playerKey,
      words: [],
      expectedChars: 0,
      players: [host],
      countdownStartedAtMs: null,
      startedAtMs: null,
      graceDeadlineMs: null,
      endedAtMs: null,
      version: 1,
    };

    await roomStore.createRoom(initialRoom);

    for (let seat = 2; seat <= 4; seat += 1) {
      await roomStore.joinRoom('PIT123', {
        playerKey: `guest:${seat}`,
        userId: null,
        guestSessionId: `guest-id-${seat}`,
        displayName: `Driver-${seat}`,
        isReady: true,
        isConnected: true,
        wordIndex: 0,
        charIndex: 0,
        correctChars: 0,
        incorrectChars: 0,
        extraChars: 0,
        missedChars: 0,
        progressPct: 0,
        wpm: 0,
        rawWpm: 0,
        accuracy: 100,
        finished: false,
        finishedAtMs: null,
        elapsedMs: null,
      });
    }

    // 5th player rejected
    await expect(
      roomStore.joinRoom('PIT123', {
        playerKey: 'guest:5',
        userId: null,
        guestSessionId: 'guest-id-5',
        displayName: 'Driver-5',
        isReady: false,
        isConnected: true,
        wordIndex: 0,
        charIndex: 0,
        correctChars: 0,
        incorrectChars: 0,
        extraChars: 0,
        missedChars: 0,
        progressPct: 0,
        wpm: 0,
        rawWpm: 0,
        accuracy: 100,
        finished: false,
        finishedAtMs: null,
        elapsedMs: null,
      }),
    ).rejects.toThrow(RoomError);

    // Host leaves -> player 2 promoted to host
    const afterLeave = await roomStore.leaveRoom('PIT123', 'user:1');
    expect(afterLeave.room?.hostPlayerKey).toBe('guest:2');
    expect(afterLeave.room?.players).toHaveLength(3);

    // Start countdown -> racing -> finish -> ranking
    await roomStore.startCountdown({
      roomCode: 'PIT123',
      hostPlayerKey: 'guest:2',
      words: ['fast', 'track', 'lap'],
      expectedChars: 14,
      countdownMs: 3000,
    });

    clock.advanceBy(3000);
    await roomStore.advanceToRacing('PIT123');

    clock.advanceBy(5000);
    const firstFinish = await roomStore.markPlayerFinished({
      roomCode: 'PIT123',
      playerKey: 'guest:2',
      progress: {
        wordIndex: 3,
        charIndex: 0,
        correctChars: 14,
        incorrectChars: 0,
        extraChars: 0,
        missedChars: 0,
      },
      gracePeriodMs: 30_000,
    });
    expect(firstFinish.shouldScheduleGraceTimer).toBe(true);
    expect(firstFinish.isFinalizationWinner).toBe(false);

    clock.advanceBy(31_000);
    const graceFinalize = await roomStore.finalizeIfGraceElapsed('PIT123');
    expect(graceFinalize.isFinalizationWinner).toBe(true);

    const ranked = rankRacePlayers(graceFinalize.room!.players);
    expect(ranked[0]?.playerKey).toBe('guest:2');
    expect(ranked[0]?.rank).toBe(1);
  });
});

