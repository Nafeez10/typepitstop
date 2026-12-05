import type { WpmTimelinePoint } from '@/types';

export interface TypingMetricsSummary {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
}

const roundToTwoDecimals = (value: number): number => Math.round(value * 100) / 100;

export const computeWpmMetrics = (params: {
  charCorrect: number;
  charIncorrect: number;
  charExtra: number;
  durationMs: number;
}): { wpm: number; rawWpm: number; accuracy: number } => {
  const safeDurationMs = Math.max(params.durationMs, 100);
  const elapsedMinutes = safeDurationMs / 60_000;

  const netWpm = Math.max(0, roundToTwoDecimals(params.charCorrect / 5 / elapsedMinutes));
  const totalTyped = params.charCorrect + params.charIncorrect + params.charExtra;
  const rawWpm = Math.max(0, roundToTwoDecimals(totalTyped / 5 / elapsedMinutes));
  const accuracy =
    totalTyped > 0
      ? Math.min(100, Math.max(0, roundToTwoDecimals((params.charCorrect / totalTyped) * 100)))
      : 100;

  return { wpm: netWpm, rawWpm, accuracy };
};

export const computeConsistency = (timeline: WpmTimelinePoint[]): number => {
  if (timeline.length <= 1) {
    return 100;
  }

  const rawValues = timeline.map((point) => point.rawWpm);
  const mean = rawValues.reduce((sum, value) => sum + value, 0) / rawValues.length;
  if (mean <= 0) {
    return 0;
  }

  const variance =
    rawValues.reduce((sum, value) => sum + (value - mean) ** 2, 0) / rawValues.length;
  const standardDeviation = Math.sqrt(variance);
  const coefficientOfVariation = (standardDeviation / mean) * 100;

  return Math.max(0, Math.min(100, roundToTwoDecimals(100 - coefficientOfVariation)));
};

