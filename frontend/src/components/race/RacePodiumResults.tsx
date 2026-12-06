import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getRacerColor } from '@/constants/race';
import type { RankedRacePlayer } from '@/types';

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
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--tp-border)] pb-5">
        <div className="space-y-1">
          <p className="font-mono-typing text-[11px] uppercase tracking-[0.16em] text-[var(--tp-subtext)]">
            CHECKERED FLAG · FINAL CLASSIFICATION
          </p>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--tp-text)] sm:text-2xl">
            {winner
              ? `${winner.displayName} — P1 · ${Math.round(winner.wpm)} WPM`
              : 'Race Finished'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
      </header>

      <section
        aria-label="Final race standings"
        className="border-b border-[var(--tp-border)] divide-y divide-[var(--tp-border)]"
      >
        {rankings.map((player) => {
          const color = getRacerColor(player.seatIndex);
          const isSelf = player.playerKey === selfPlayerKey;
          const barWidthPct = Math.max(8, Math.round((player.wpm / highestWpm) * 100));

          return (
            <div
              key={player.playerKey}
              className={`space-y-3 px-2 py-4 sm:px-3 ${
                isSelf ? 'bg-[var(--tp-bg-subtle)]/75' : ''
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    style={{ backgroundColor: color.hex }}
                    className="h-7 w-[3px] shrink-0 rounded-[1px]"
                    aria-hidden="true"
                  />
                  <span
                    className={`font-display w-10 shrink-0 text-base font-semibold tabular-nums sm:text-lg ${
                      player.rank === 1 ? 'text-[var(--tp-accent)]' : 'text-[var(--tp-subtext)]'
                    }`}
                  >
                    P{player.rank}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--tp-text)] sm:text-[15px]">
                        {player.displayName}
                      </span>
                      {isSelf && (
                        <span className="shrink-0 font-mono-typing text-[11px] font-semibold text-[var(--tp-text)]">
                          [you]
                        </span>
                      )}
                    </div>
                    <p className="font-mono-typing text-xs text-[var(--tp-subtext)]">
                      {player.finished
                        ? `Finished in ${((player.elapsedMs ?? 0) / 1000).toFixed(2)}s`
                        : `${player.progressPct.toFixed(0)}% · DNF`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-5 pl-10 font-mono-typing text-sm tabular-nums sm:gap-7 sm:pl-0">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] uppercase text-[var(--tp-subtext)]">wpm</p>
                    <p className="text-xl font-bold text-[var(--tp-accent)]">
                      {Math.round(player.wpm)}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] uppercase text-[var(--tp-subtext)]">raw</p>
                    <p className="text-[var(--tp-text)]">{Math.round(player.rawWpm)}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] uppercase text-[var(--tp-subtext)]">acc</p>
                    <p className="text-[var(--tp-text)]">{player.accuracy.toFixed(1)}%</p>
                  </div>
                </div>
              </div>

              <div className="h-[3px] w-full overflow-hidden rounded-[1px] bg-[var(--tp-bg-subtle)]">
                <div
                  style={{ width: `${barWidthPct}%`, backgroundColor: color.hex }}
                  className="h-full rounded-[1px] transition-all duration-300"
                />
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};

export default RacePodiumResults;
