import { RotateCcw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getRacerColor } from '@/constants/race';
import type { RankedRacePlayer } from '@/types';
import { getInitials } from '@/utils/user';

interface Props {
  rankings: RankedRacePlayer[];
  selfPlayerKey: string | null;
  isHost: boolean;
  onRequestRematch: () => void;
  onExitToHub: () => void;
}

const RacePodiumResults = ({
  rankings,
  selfPlayerKey,
  isHost,
  onRequestRematch,
  onExitToHub,
}: Props) => {
  const winner = rankings[0] ?? null;

  return (
    <Card className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--tp-accent)] text-[var(--tp-accent-text)]">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">
              Checkered Flag • Highest WPM Wins
            </p>
            <h2 className="text-2xl font-bold text-[var(--tp-text)]">
              {winner
                ? `${winner.displayName} wins at ${Math.round(winner.wpm)} WPM!`
                : 'Race Finished'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onExitToHub}>
            Back to Hub
          </Button>
          {isHost && (
            <Button onClick={onRequestRematch}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Rematch Lobby
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {rankings.map((player) => {
          const color = getRacerColor(player.seatIndex);
          const isSelf = player.playerKey === selfPlayerKey;

          return (
            <div
              key={player.playerKey}
              className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border px-4 py-3 ${
                player.rank === 1
                  ? 'border-[var(--tp-accent)] bg-[var(--tp-bg)]'
                  : 'border-[var(--tp-border)] bg-[var(--tp-bg)]/70'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-6 font-mono-typing text-lg font-bold text-[var(--tp-accent)]">
                  #{player.rank}
                </span>
                <span
                  style={{ backgroundColor: color.hex, color: '#111114' }}
                  className="flex h-8 w-8 items-center justify-center rounded-full font-mono-typing text-xs font-bold"
                >
                  {getInitials(player.displayName)}
                </span>
                <div>
                  <p className="font-semibold text-[var(--tp-text)]">
                    {player.displayName}
                    {isSelf && (
                      <span className="ml-2 rounded bg-[var(--tp-bg-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--tp-accent)]">
                        You
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--tp-subtext)]">
                    {player.finished
                      ? `Finished in ${((player.elapsedMs ?? 0) / 1000).toFixed(2)}s`
                      : `${player.progressPct.toFixed(0)}% completed (DNF)`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-6 font-mono-typing text-sm">
                <div className="text-right">
                  <p className="text-xs text-[var(--tp-subtext)]">wpm</p>
                  <p className="text-lg font-bold text-[var(--tp-accent)]">
                    {Math.round(player.wpm)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[var(--tp-subtext)]">raw</p>
                  <p className="text-[var(--tp-text)]">{Math.round(player.rawWpm)}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[var(--tp-subtext)]">acc</p>
                  <p className="text-[var(--tp-text)]">{player.accuracy.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

export default RacePodiumResults;

