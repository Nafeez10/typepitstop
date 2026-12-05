import { Flag } from 'lucide-react';
import { getRacerColor } from '@/constants/race';
import { useRaceTickPlayers } from '@/hooks/useRaceTickStore';
import { getInitials } from '@/utils/user';

interface Props {
  selfPlayerKey: string | null;
}

const PercentageRaceTrack = ({ selfPlayerKey }: Props) => {
  const players = useRaceTickPlayers();

  if (players.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Live race percentage progress"
      className="w-full rounded-xl border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] p-4"
    >
      <div className="mb-3 flex items-center justify-between text-xs text-[var(--tp-subtext)]">
        <span className="font-mono-typing font-semibold uppercase tracking-wider text-[var(--tp-text)]">
          Pit-Lane Progress
        </span>
        <span className="flex items-center gap-1">
          <Flag className="h-3.5 w-3.5 text-[var(--tp-accent)]" aria-hidden="true" />
          Highest WPM wins
        </span>
      </div>

      <div className="flex flex-col gap-2.5">
        {players.map((player) => {
          const racerColor = getRacerColor(player.seatIndex);
          const isSelf = player.playerKey === selfPlayerKey;
          const clampedPct = Math.min(100, Math.max(0, player.progressPct));
          const scaleRatio = clampedPct / 100;

          return (
            <div key={player.playerKey} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    style={{ backgroundColor: racerColor.hex, color: '#111114' }}
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold"
                  >
                    {getInitials(player.displayName)}
                  </span>
                  <span className="font-medium text-[var(--tp-text)]">
                    {player.displayName}
                    {isSelf && (
                      <span className="ml-1.5 rounded bg-[var(--tp-bg)] px-1.5 py-0.5 text-[10px] text-[var(--tp-accent)]">
                        You
                      </span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-3 font-mono-typing">
                  <span className="text-[var(--tp-subtext)]">{clampedPct.toFixed(0)}%</span>
                  <span className="min-w-[64px] text-right font-semibold text-[var(--tp-accent)]">
                    {Math.round(player.wpm)} wpm
                  </span>
                </div>
              </div>

              <div
                role="progressbar"
                aria-label={`${player.displayName} race completion`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(clampedPct)}
                className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--tp-bg)]"
              >
                <div
                  style={{
                    backgroundColor: racerColor.hex,
                    transform: `scaleX(${scaleRatio})`,
                  }}
                  className="h-full w-full origin-left rounded-full transition-transform duration-100 ease-linear"
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default PercentageRaceTrack;

