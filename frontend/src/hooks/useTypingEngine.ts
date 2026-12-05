import { useCallback, useEffect, useRef, useState } from 'react';
import type { WpmTimelinePoint } from '@/types';
import { computeConsistency, computeWpmMetrics } from '@/utils/typingMath';
import { publishTypingClockSnapshot } from './useTypingClockStore';

export type EngineStatus = 'idle' | 'running' | 'finished';

export interface TypingProgressSnapshot {
  wordIndex: number;
  charIndex: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
}

export interface TypingFinishSnapshot extends TypingProgressSnapshot {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  durationMs: number;
  wpmTimeline: WpmTimelinePoint[];
}

export interface UseTypingEngineOptions {
  words: string[];
  mode: 'time' | 'words' | 'quote' | 'race';
  modeValue: number;
  disabled?: boolean;
  externalStartAtMs?: number | null;
  onProgress?: (snapshot: TypingProgressSnapshot) => void;
  onFinish?: (summary: TypingFinishSnapshot) => void;
}

const computeCharacterCounts = (
  words: string[],
  typedWords: string[],
  activeWordIndex: number,
  activeInput: string,
): {
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
} => {
  let correctChars = 0;
  let incorrectChars = 0;
  let extraChars = 0;
  let missedChars = 0;

  for (let wordIdx = 0; wordIdx <= activeWordIndex && wordIdx < words.length; wordIdx += 1) {
    const targetWord = words[wordIdx] ?? '';
    const typedWord = wordIdx === activeWordIndex ? activeInput : (typedWords[wordIdx] ?? '');
    const isCompletedWord = wordIdx < activeWordIndex;

    const sharedLength = Math.min(targetWord.length, typedWord.length);
    for (let charIdx = 0; charIdx < sharedLength; charIdx += 1) {
      if (typedWord[charIdx] === targetWord[charIdx]) {
        correctChars += 1;
      } else {
        incorrectChars += 1;
      }
    }

    if (typedWord.length > targetWord.length) {
      extraChars += typedWord.length - targetWord.length;
    } else if (isCompletedWord && typedWord.length < targetWord.length) {
      missedChars += targetWord.length - typedWord.length;
    }

    if (isCompletedWord) {
      correctChars += 1;
    }
  }

  return { correctChars, incorrectChars, extraChars, missedChars };
};

export const useTypingEngine = (options: UseTypingEngineOptions) => {
  const { words, mode, modeValue, disabled = false, externalStartAtMs, onProgress, onFinish } =
    options;

  const [status, setStatus] = useState<EngineStatus>('idle');
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentInput, setCurrentInput] = useState('');
  const [typedWords, setTypedWords] = useState<string[]>([]);
  const [finalSummary, setFinalSummary] = useState<TypingFinishSnapshot | null>(null);

  const startedAtMsRef = useRef<number | null>(null);
  const timelineRef = useRef<WpmTimelinePoint[]>([]);
  const lastRecordedSecondRef = useRef<number>(0);
  const lastProgressEmitMsRef = useRef<number>(0);
  const statusRef = useRef<EngineStatus>('idle');
  const typedWordsRef = useRef<string[]>([]);
  const currentWordIndexRef = useRef<number>(0);
  const currentInputRef = useRef<string>('');
  const isComposingRef = useRef<boolean>(false);
  const wordsIdentityRef = useRef<string>('');

  const syncClockStore = useCallback(
    (elapsedMs: number, nextStatus: EngineStatus, nextWordIndex: number, nextInput: string) => {
      const counts = computeCharacterCounts(
        words,
        typedWordsRef.current,
        Math.min(nextWordIndex, Math.max(0, words.length - 1)),
        nextInput,
      );
      const metrics = computeWpmMetrics({
        charCorrect: counts.correctChars,
        charIncorrect: counts.incorrectChars,
        charExtra: counts.extraChars,
        durationMs: Math.max(elapsedMs, 500),
      });
      const remainingSeconds =
        mode === 'time' ? Math.max(0, Math.ceil((modeValue * 1000 - elapsedMs) / 1000)) : null;

      publishTypingClockSnapshot({
        status: nextStatus,
        mode,
        wordIndex: nextWordIndex,
        totalWords: words.length,
        wpm: nextStatus === 'idle' ? 0 : Math.round(metrics.wpm),
        accuracy: Math.round(metrics.accuracy),
        remainingSeconds,
      });
    },
    [mode, modeValue, words],
  );

  const reset = useCallback(() => {
    statusRef.current = 'idle';
    startedAtMsRef.current = null;
    timelineRef.current = [];
    lastRecordedSecondRef.current = 0;
    lastProgressEmitMsRef.current = 0;
    typedWordsRef.current = [];
    currentWordIndexRef.current = 0;
    currentInputRef.current = '';
    setStatus('idle');
    setCurrentWordIndex(0);
    setCurrentInput('');
    setTypedWords((previous) => (previous.length === 0 ? previous : []));
    setFinalSummary(null);
    publishTypingClockSnapshot({
      status: 'idle',
      mode,
      wordIndex: 0,
      totalWords: words.length,
      wpm: 0,
      accuracy: 100,
      remainingSeconds: mode === 'time' ? modeValue : null,
    });
  }, [mode, modeValue, words.length]);

  const wordsSignature = `${mode}:${modeValue}:${words.join('\u0000')}`;

  useEffect(() => {
    if (wordsIdentityRef.current === wordsSignature) {
      return;
    }
    wordsIdentityRef.current = wordsSignature;
    reset();
  }, [reset, wordsSignature]);

  const finishTest = useCallback(
    (finalTypedWords: string[], finalWordIndex: number, finalActiveInput: string) => {
      if (statusRef.current === 'finished') {
        return;
      }

      statusRef.current = 'finished';
      setStatus('finished');

      const nowMs = Date.now();
      const startMs = externalStartAtMs ?? startedAtMsRef.current ?? nowMs - 500;
      const durationMs =
        mode === 'time' ? modeValue * 1000 : Math.max(500, nowMs - startMs);

      const counts = computeCharacterCounts(
        words,
        finalTypedWords,
        Math.min(finalWordIndex, Math.max(0, words.length - 1)),
        finalActiveInput,
      );
      const metrics = computeWpmMetrics({
        charCorrect: counts.correctChars,
        charIncorrect: counts.incorrectChars,
        charExtra: counts.extraChars,
        durationMs,
      });

      const timeline = [...timelineRef.current];
      const finalSecond = Math.max(1, Math.round(durationMs / 1000));
      if (timeline.length === 0 || timeline[timeline.length - 1]!.second < finalSecond) {
        timeline.push({
          second: finalSecond,
          wpm: metrics.wpm,
          rawWpm: metrics.rawWpm,
          errors: counts.incorrectChars + counts.extraChars,
        });
      }

      const summary: TypingFinishSnapshot = {
        wordIndex: finalWordIndex,
        charIndex: finalActiveInput.length,
        correctChars: counts.correctChars,
        incorrectChars: counts.incorrectChars,
        extraChars: counts.extraChars,
        missedChars: counts.missedChars,
        wpm: metrics.wpm,
        rawWpm: metrics.rawWpm,
        accuracy: metrics.accuracy,
        consistency: computeConsistency(timeline),
        durationMs,
        wpmTimeline: timeline,
      };

      publishTypingClockSnapshot({
        status: 'finished',
        mode,
        wordIndex: words.length,
        totalWords: words.length,
        wpm: Math.round(metrics.wpm),
        accuracy: Math.round(metrics.accuracy),
        remainingSeconds: mode === 'time' ? 0 : null,
      });

      setFinalSummary(summary);
      onFinish?.(summary);
    },
    [externalStartAtMs, mode, modeValue, onFinish, words],
  );

  // Isolated 200ms timer ticks push to external store — zero parent/WordToken React re-renders
  useEffect(() => {
    if (status !== 'running') {
      return;
    }

    const intervalId = window.setInterval(() => {
      const nowMs = Date.now();
      const startMs = externalStartAtMs ?? startedAtMsRef.current ?? nowMs;
      const currentElapsedMs = Math.max(0, nowMs - startMs);

      syncClockStore(
        currentElapsedMs,
        'running',
        currentWordIndexRef.current,
        currentInputRef.current,
      );

      const elapsedSeconds = Math.floor(currentElapsedMs / 1000);
      if (elapsedSeconds > lastRecordedSecondRef.current) {
        lastRecordedSecondRef.current = elapsedSeconds;
        const counts = computeCharacterCounts(
          words,
          typedWordsRef.current,
          currentWordIndexRef.current,
          currentInputRef.current,
        );
        const sampleMetrics = computeWpmMetrics({
          charCorrect: counts.correctChars,
          charIncorrect: counts.incorrectChars,
          charExtra: counts.extraChars,
          durationMs: Math.max(currentElapsedMs, 500),
        });
        timelineRef.current.push({
          second: elapsedSeconds,
          wpm: sampleMetrics.wpm,
          rawWpm: sampleMetrics.rawWpm,
          errors: counts.incorrectChars + counts.extraChars,
        });
      }

      if (mode === 'time' && currentElapsedMs >= modeValue * 1000) {
        finishTest(
          typedWordsRef.current,
          currentWordIndexRef.current,
          currentInputRef.current,
        );
      }
    }, 200);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [externalStartAtMs, finishTest, mode, modeValue, status, syncClockStore, words]);

  const emitProgressThrottled = useCallback(
    (
      nextTypedWords: string[],
      nextWordIndex: number,
      nextInput: string,
      forceEmit: boolean,
    ) => {
      if (!onProgress) {
        return;
      }
      const nowMs = Date.now();
      if (!forceEmit && nowMs - lastProgressEmitMsRef.current < 120) {
        return;
      }
      lastProgressEmitMsRef.current = nowMs;
      const counts = computeCharacterCounts(words, nextTypedWords, nextWordIndex, nextInput);
      onProgress({
        wordIndex: nextWordIndex,
        charIndex: nextInput.length,
        ...counts,
      });
    },
    [onProgress, words],
  );

  const handleInputChange = useCallback(
    (rawNextValue: string) => {
      if (disabled || statusRef.current === 'finished' || words.length === 0) {
        return;
      }
      if (isComposingRef.current) {
        setCurrentInput(rawNextValue);
        return;
      }

      if (statusRef.current === 'idle') {
        statusRef.current = 'running';
        startedAtMsRef.current = externalStartAtMs ?? Date.now();
        setStatus('running');
      }

      const startMs = externalStartAtMs ?? startedAtMsRef.current ?? Date.now();
      const currentElapsedMs = Math.max(0, Date.now() - startMs);

      if (rawNextValue.endsWith(' ')) {
        const trimmedWord = rawNextValue.slice(0, -1);
        if (trimmedWord.length === 0 && currentInputRef.current.length === 0) {
          return;
        }

        const nextTypedWords = [...typedWordsRef.current];
        nextTypedWords[currentWordIndexRef.current] = trimmedWord;
        typedWordsRef.current = nextTypedWords;
        setTypedWords(nextTypedWords);

        const nextWordIndex = currentWordIndexRef.current + 1;
        if (nextWordIndex >= words.length) {
          currentInputRef.current = trimmedWord;
          setCurrentInput(trimmedWord);
          finishTest(nextTypedWords, currentWordIndexRef.current, trimmedWord);
          return;
        }

        currentWordIndexRef.current = nextWordIndex;
        currentInputRef.current = '';
        setCurrentWordIndex(nextWordIndex);
        setCurrentInput('');
        syncClockStore(currentElapsedMs, 'running', nextWordIndex, '');
        emitProgressThrottled(nextTypedWords, nextWordIndex, '', true);
        return;
      }

      const cappedInput = rawNextValue.slice(0, 32);
      currentInputRef.current = cappedInput;
      setCurrentInput(cappedInput);

      const activeTargetWord = words[currentWordIndexRef.current] ?? '';
      const isLastWord = currentWordIndexRef.current === words.length - 1;
      if (isLastWord && mode !== 'time' && cappedInput === activeTargetWord) {
        const nextTypedWords = [...typedWordsRef.current];
        nextTypedWords[currentWordIndexRef.current] = cappedInput;
        typedWordsRef.current = nextTypedWords;
        setTypedWords(nextTypedWords);
        finishTest(nextTypedWords, currentWordIndexRef.current, cappedInput);
        return;
      }

      syncClockStore(currentElapsedMs, 'running', currentWordIndexRef.current, cappedInput);
      emitProgressThrottled(typedWordsRef.current, currentWordIndexRef.current, cappedInput, false);
    },
    [disabled, emitProgressThrottled, externalStartAtMs, finishTest, mode, syncClockStore, words],
  );

  const handleKeyDown = useCallback(
    (key: string) => {
      if (disabled || statusRef.current === 'finished') {
        return;
      }

      if (
        key === 'Backspace' &&
        currentInputRef.current.length === 0 &&
        currentWordIndexRef.current > 0
      ) {
        const previousIndex = currentWordIndexRef.current - 1;
        const previousTarget = words[previousIndex] ?? '';
        const previousTyped = typedWordsRef.current[previousIndex] ?? '';

        if (previousTyped !== previousTarget) {
          currentWordIndexRef.current = previousIndex;
          currentInputRef.current = previousTyped;
          setCurrentWordIndex(previousIndex);
          setCurrentInput(previousTyped);
        }
      }
    },
    [disabled, words],
  );

  const handleCompositionStart = useCallback(() => {
    isComposingRef.current = true;
  }, []);

  const handleCompositionEnd = useCallback(
    (finalValue: string) => {
      isComposingRef.current = false;
      handleInputChange(finalValue);
    },
    [handleInputChange],
  );

  return {
    status,
    currentWordIndex,
    currentInput,
    typedWords,
    finalSummary,
    reset,
    handleInputChange,
    handleKeyDown,
    handleCompositionStart,
    handleCompositionEnd,
  };
};
