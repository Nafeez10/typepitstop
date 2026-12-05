import type { RacePlayer } from '../entities/RaceRoom';

export interface RankedRacePlayer extends RacePlayer {
  rank: number;
}

export const rankRacePlayers = (players: readonly RacePlayer[]): RankedRacePlayer[] => {
  const sortedPlayers = [...players].sort((firstPlayer, secondPlayer) => {
    if (firstPlayer.finished !== secondPlayer.finished) {
      return firstPlayer.finished ? -1 : 1;
    }
    if (secondPlayer.wpm !== firstPlayer.wpm) {
      return secondPlayer.wpm - firstPlayer.wpm;
    }
    if (secondPlayer.accuracy !== firstPlayer.accuracy) {
      return secondPlayer.accuracy - firstPlayer.accuracy;
    }
    const firstElapsed = firstPlayer.elapsedMs ?? Number.MAX_SAFE_INTEGER;
    const secondElapsed = secondPlayer.elapsedMs ?? Number.MAX_SAFE_INTEGER;
    if (firstElapsed !== secondElapsed) {
      return firstElapsed - secondElapsed;
    }
    return secondPlayer.progressPct - firstPlayer.progressPct;
  });

  return sortedPlayers.map((player, index) => ({
    ...player,
    rank: index + 1,
  }));
};

