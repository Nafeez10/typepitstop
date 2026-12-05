import { ValidationError } from '../../../../shared/domain/AppError';
import { calculateWpmMetrics } from '../../../typing/index';
import type { RacePlayer, RaceRoom } from '../entities/RaceRoom';

const MAX_PLAUSIBLE_RACE_WPM = 300;

export interface IncomingRaceProgress {
  wordIndex: number;
  charIndex: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
}

export const validateRaceProgressInput = (
  room: RaceRoom,
  previousPlayer: RacePlayer,
  incoming: IncomingRaceProgress,
  elapsedMs: number,
): void => {
  if (incoming.wordIndex < 0 || incoming.wordIndex > room.words.length) {
    throw new ValidationError('Word index is out of bounds', { code: 'INVALID_WORD_INDEX' });
  }

  const targetWord = room.words[incoming.wordIndex] ?? '';
  if (incoming.charIndex < 0 || incoming.charIndex > targetWord.length + 12) {
    throw new ValidationError('Character index is out of bounds', { code: 'INVALID_CHAR_INDEX' });
  }

  if (incoming.correctChars > room.expectedChars + room.words.length) {
    throw new ValidationError('Correct character count exceeds passage length', {
      code: 'CHAR_BOUND_EXCEEDED',
    });
  }

  if (incoming.wordIndex + 5 < previousPlayer.wordIndex) {
    throw new ValidationError('Invalid backward word jump', { code: 'NON_MONOTONIC_PROGRESS' });
  }

  if (elapsedMs >= 2000) {
    const computedMetrics = calculateWpmMetrics({
      charCorrect: incoming.correctChars,
      charIncorrect: incoming.incorrectChars,
      charExtra: incoming.extraChars,
      durationMs: elapsedMs,
    });
    if (computedMetrics.wpm > MAX_PLAUSIBLE_RACE_WPM) {
      throw new ValidationError('Typing speed exceeds plausible limit', {
        code: 'PLAUSIBILITY_WPM_EXCEEDED',
      });
    }
  }
};

