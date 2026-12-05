import { useSyncExternalStore } from 'react';
import type { RaceTickPlayerSnapshot } from '@/types';

type StoreListener = () => void;

const EMPTY_PLAYERS: RaceTickPlayerSnapshot[] = [];

interface TickStoreState {
  orderedPlayers: RaceTickPlayerSnapshot[];
  opponentsByWord: Record<number, RaceTickPlayerSnapshot[]>;
}

const EMPTY_STATE: TickStoreState = {
  orderedPlayers: EMPTY_PLAYERS,
  opponentsByWord: {},
};

let currentState: TickStoreState = EMPTY_STATE;
const storeListeners = new Set<StoreListener>();
let flushTimer: number | null = null;
let pendingUpdate: { players: RaceTickPlayerSnapshot[]; selfPlayerKey: string | null } | null =
  null;

const notifyListeners = () => {
  for (const listener of storeListeners) {
    listener();
  }
};

const areWordOpponentListsEqual = (
  previousList: RaceTickPlayerSnapshot[] | undefined,
  nextList: RaceTickPlayerSnapshot[],
): boolean => {
  if (!previousList || previousList.length !== nextList.length) {
    return false;
  }
  return previousList.every((previousOpponent, index) => {
    const nextOpponent = nextList[index];
    return (
      nextOpponent !== undefined &&
      previousOpponent.playerKey === nextOpponent.playerKey &&
      previousOpponent.charIndex === nextOpponent.charIndex &&
      previousOpponent.wpm === nextOpponent.wpm
    );
  });
};

const commitTickPlayers = (
  players: RaceTickPlayerSnapshot[],
  selfPlayerKey: string | null,
) => {
  const orderedPlayers = [...players].sort(
    (firstPlayer, secondPlayer) => firstPlayer.seatIndex - secondPlayer.seatIndex,
  );

  const groupedOpponents: Record<number, RaceTickPlayerSnapshot[]> = {};
  for (const player of orderedPlayers) {
    if (player.playerKey === selfPlayerKey || player.finished) {
      continue;
    }
    const existingGroup = groupedOpponents[player.wordIndex];
    if (existingGroup) {
      existingGroup.push(player);
    } else {
      groupedOpponents[player.wordIndex] = [player];
    }
  }

  // Preserve exact array references for untouched words so React.memo/useSyncExternalStore skips re-renders
  const nextOpponentsByWord: Record<number, RaceTickPlayerSnapshot[]> = {};
  for (const [rawWordIndex, nextList] of Object.entries(groupedOpponents)) {
    const wordIndex = Number(rawWordIndex);
    const previousList = currentState.opponentsByWord[wordIndex];
    nextOpponentsByWord[wordIndex] =
      previousList && areWordOpponentListsEqual(previousList, nextList) ? previousList : nextList;
  }

  currentState = {
    orderedPlayers,
    opponentsByWord: nextOpponentsByWord,
  };
  notifyListeners();
};

export const pushRaceTickPlayers = (
  players: RaceTickPlayerSnapshot[],
  selfPlayerKey: string | null,
) => {
  pendingUpdate = { players, selfPlayerKey };
  if (flushTimer !== null) {
    return;
  }
  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    if (pendingUpdate) {
      const batch = pendingUpdate;
      pendingUpdate = null;
      commitTickPlayers(batch.players, batch.selfPlayerKey);
    }
  }, 80);
};

export const resetRaceTickStore = (
  initialPlayers: RaceTickPlayerSnapshot[] = [],
  selfPlayerKey: string | null = null,
) => {
  if (flushTimer !== null) {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
  pendingUpdate = null;
  commitTickPlayers(initialPlayers, selfPlayerKey);
};

const subscribeTickStore = (listener: StoreListener) => {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
};

export const useRaceTickPlayers = (): RaceTickPlayerSnapshot[] =>
  useSyncExternalStore(
    subscribeTickStore,
    () => currentState.orderedPlayers,
    () => EMPTY_PLAYERS,
  );

export const useOpponentsAtWord = (wordIndex: number): RaceTickPlayerSnapshot[] =>
  useSyncExternalStore(
    subscribeTickStore,
    () => currentState.opponentsByWord[wordIndex] ?? EMPTY_PLAYERS,
    () => EMPTY_PLAYERS,
  );
