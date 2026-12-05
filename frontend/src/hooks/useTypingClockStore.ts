import { useSyncExternalStore } from 'react';

export interface TypingClockSnapshot {
  status: 'idle' | 'running' | 'finished';
  mode: 'time' | 'words' | 'quote' | 'race';
  wordIndex: number;
  totalWords: number;
  wpm: number;
  accuracy: number;
  remainingSeconds: number | null;
}

const DEFAULT_SNAPSHOT: TypingClockSnapshot = {
  status: 'idle',
  mode: 'words',
  wordIndex: 0,
  totalWords: 0,
  wpm: 0,
  accuracy: 100,
  remainingSeconds: null,
};

type ClockListener = () => void;

let currentSnapshot: TypingClockSnapshot = DEFAULT_SNAPSHOT;
const listeners = new Set<ClockListener>();

const emitSnapshot = () => {
  for (const listener of listeners) {
    listener();
  }
};

export const publishTypingClockSnapshot = (nextSnapshot: TypingClockSnapshot) => {
  if (
    currentSnapshot.status === nextSnapshot.status &&
    currentSnapshot.mode === nextSnapshot.mode &&
    currentSnapshot.wordIndex === nextSnapshot.wordIndex &&
    currentSnapshot.totalWords === nextSnapshot.totalWords &&
    currentSnapshot.wpm === nextSnapshot.wpm &&
    currentSnapshot.accuracy === nextSnapshot.accuracy &&
    currentSnapshot.remainingSeconds === nextSnapshot.remainingSeconds
  ) {
    return;
  }
  currentSnapshot = nextSnapshot;
  emitSnapshot();
};

const subscribeClockStore = (listener: ClockListener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useTypingClockSnapshot = (): TypingClockSnapshot =>
  useSyncExternalStore(
    subscribeClockStore,
    () => currentSnapshot,
    () => DEFAULT_SNAPSHOT,
  );

