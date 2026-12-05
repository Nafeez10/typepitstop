import type { WpmTimelinePoint } from '../../infrastructure/persistence/typing.schema';
import type { TypingMode } from '../entities/TypingResult';

export interface WpmCalculationInput {
  charCorrect: number;
  charIncorrect: number;
  charExtra: number;
  durationMs: number;
}

export interface WpmCalculationOutput {
  wpm: number;
  rawWpm: number;
  accuracy: number;
}

const roundToTwoDecimals = (value: number): number => Math.round(value * 100) / 100;

export const calculateWpmMetrics = (input: WpmCalculationInput): WpmCalculationOutput => {
  const safeDurationMs = Math.max(input.durationMs, 100);
  const elapsedMinutes = safeDurationMs / 60_000;

  const netWpm = Math.max(0, roundToTwoDecimals(input.charCorrect / 5 / elapsedMinutes));
  const totalTypedChars = input.charCorrect + input.charIncorrect + input.charExtra;
  const rawWpm = Math.max(0, roundToTwoDecimals(totalTypedChars / 5 / elapsedMinutes));

  const accuracy =
    totalTypedChars > 0
      ? Math.min(100, Math.max(0, roundToTwoDecimals((input.charCorrect / totalTypedChars) * 100)))
      : 100;

  return {
    wpm: netWpm,
    rawWpm,
    accuracy,
  };
};

export const calculateConsistency = (timeline: WpmTimelinePoint[]): number => {
  if (timeline.length <= 1) {
    return 100;
  }

  const values = timeline.map((point) => point.rawWpm);
  const mean = values.reduce((accumulator, value) => accumulator + value, 0) / values.length;
  if (mean <= 0) {
    return 0;
  }

  const variance =
    values.reduce((accumulator, value) => accumulator + (value - mean) ** 2, 0) / values.length;
  const standardDeviation = Math.sqrt(variance);
  const coefficientOfVariation = (standardDeviation / mean) * 100;

  return Math.max(0, Math.min(100, roundToTwoDecimals(100 - coefficientOfVariation)));
};

export const buildPersonalBestModeKey = (
  mode: TypingMode,
  modeValue: number,
  punctuation: boolean,
  numbers: boolean,
): string => {
  const modifiers = `${punctuation ? ':p' : ''}${numbers ? ':n' : ''}`;
  return `${mode}:${modeValue}${modifiers}`;
};

