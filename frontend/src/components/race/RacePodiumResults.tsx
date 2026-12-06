import { RotateCcw, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  const highestWpm = Math.max(1, ...rankings.map((player) => player.wpm));

  return (
    <div className="w-full space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--tp-border)]/80 bg-[var(--tp-bg-subtle)]/60 p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--tp-accent)] text-[var(--tp-accent-text)]">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="font-mono-typing text-xs uppercase tracking-wider text-[var(--tp-subtext)]">
              Checkered Flag · Highest Net WPM Wins
            </p>
            <h2 className="text-2xl font-bold text-[var(--tp-text)]">
              {winner
                ? `${winner.displayName} takes P1 at ${Math.round(winner.wpm)} WPM`
                : 'Race Finished'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onExitToHub}>
            Back to Pit Race
          </Button>
          {isHost && (
            <Button onClick={onRequestRematch}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Rematch Lobby
            </Button>
          )}
        </div>
      </section>

      <div className="space-y-3">
        {rankings.map((player) => {
          const color = getRacerColor(player.seatIndex);
          const isSelf = player.playerKey === selfPlayerKey;
          const barWidthPct = Math.max(8, Math.round((player.wpm / highestWpm) * 100));

          return (
            <div
              key={player.playerKey}
              className={`rounded-xl border px-5 py-4 ${
                player.rank === 1
                  ? 'border-[var(--tp-accent)]/70 bg-[var(--tp-bg-subtle)]/75'
                  : 'border-[var(--tp-border)]/80 bg-[var(--tp-bg-subtle)]/45'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <span className="w-7 font-mono-typing text-xl font-bold text-[var(--tp-accent)]">
                    #{player.rank}
                  </span>
                  <span
                    style={{ backgroundColor: color.hex, color: '#111114' }}
                    className="flex h-9 w-9 items-center justify-center rounded-full font-mono-typing text-xs font-bold"
                  >
                    {getInitials(player.displayName)}
                  </span>
                  <div>
                    <p className="font-semibold text-[var(--tp-text)]">
                      {player.displayName}
                      {isSelf && (
                        <span className="ml-2 rounded bg-[var(--tp-bg)] px-1.5 py-0.5 font-mono-typing text-[10px] text-[var(--tp-accent)]">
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

                <div className="flex items-center gap-7 font-mono-typing text-sm">
                  <div className="text-right">
                    <p className="text-[11px] uppercase text-[var(--tp-subtext)]">wpm</p>
                    <p className="text-xl font-bold text-[var(--tp-accent)]">
                      {Math.round(player.wpm)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase text-[var(--tp-subtext)]">raw</p>
                    <p className="text-[var(--tp-text)]">{Math.round(player.rawWpm)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase text-[var(--tp-subtext)]">acc</p>
                    <p className="text-[var(--tp-text)]">{player.accuracy.toFixed(1)}%</p>
                  </div>
                </div>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--tp-bg)]">
                <div
                  style={{ width: `${barWidthPct}%`, backgroundColor: color.hex }}
                  className="h-full rounded-full transition-all duration-300"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RacePodiumResults;
