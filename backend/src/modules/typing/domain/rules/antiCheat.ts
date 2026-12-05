import { ValidationError } from '../../../../shared/domain/AppError';
import type { PassageAttempt } from '../entities/TypingResult';

export const MAX_PLAUSIBLE_WPM = 300;
const MIN_DURATION_MS = 1000;
const CLOCK_SKEW_TOLERANCE_MS = 500;

export interface SoloSubmissionCheckInput {
  attempt: PassageAttempt;
  durationMs: number;
  wpm: number;
  charCorrect: number;
  charIncorrect: number;
  charExtra: number;
  charMissed: number;
  nowMs: number;
}

export const validateSoloSubmission = (input: SoloSubmissionCheckInput): void => {
  if (input.durationMs < MIN_DURATION_MS) {
    throw new ValidationError('Test duration is too short to be valid', {
      code: 'DURATION_TOO_SHORT',
    });
  }

  const elapsedSinceIssuedMs = input.nowMs - input.attempt.issuedAtMs;
  if (elapsedSinceIssuedMs + CLOCK_SKEW_TOLERANCE_MS < input.durationMs) {
    throw new ValidationError('Reported duration exceeds elapsed server time', {
      code: 'IMPOSSIBLE_DURATION',
    });
  }

  if (input.attempt.mode === 'time') {
    const expectedMs = input.attempt.modeValue * 1000;
    if (input.durationMs < expectedMs - CLOCK_SKEW_TOLERANCE_MS) {
      throw new ValidationError('Timed test ended before target duration', {
        code: 'INCOMPLETE_TIMED_TEST',
      });
    }
  }

  if (input.wpm > MAX_PLAUSIBLE_WPM) {
    throw new ValidationError('Reported typing speed exceeds plausible limits', {
      code: 'PLAUSIBILITY_WPM_EXCEEDED',
    });
  }

  if (input.charCorrect > input.attempt.expectedChars + input.attempt.wordCount) {
    throw new ValidationError('Character count exceeds passage bounds', {
      code: 'CHAR_BOUND_EXCEEDED',
    });
  }

  const totalAccountedChars =
    input.charCorrect + input.charIncorrect + input.charExtra + input.charMissed;
  if (totalAccountedChars <= 0) {
    throw new ValidationError('No keystrokes recorded for submission', {
      code: 'EMPTY_SUBMISSION',
    });
  }
};

