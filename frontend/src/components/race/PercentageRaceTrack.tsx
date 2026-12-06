import { getRacerColor } from '@/constants/race';
import { useRaceTickPlayers } from '@/hooks/useRaceTickStore';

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
      className="w-full border-y border-[var(--tp-border)] bg-[var(--tp-bg-subtle)]/40 px-3 py-3"
    >
      <div className="mb-2.5 flex items-center justify-between font-mono-typing text-[10px] uppercase tracking-[0.16em] text-[var(--tp-subtext)]">
        <span>LIVE TELEMETRY</span>
        <span>NET WPM WINS</span>
      </div>

      <div className="flex flex-col gap-2.5">
        {players.map((player) => {
          const racerColor = getRacerColor(player.seatIndex);
          const isSelf = player.playerKey === selfPlayerKey;
          const clampedPct = Math.min(100, Math.max(0, player.progressPct));
          const scaleRatio = clampedPct / 100;

          return (
            <div key={player.playerKey} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    style={{ backgroundColor: racerColor.hex }}
                    className="h-3.5 w-[3px] shrink-0 rounded-[1px]"
                    aria-hidden="true"
                  />
                  <span className="shrink-0 font-mono-typing text-[10px] font-bold tabular-nums text-[var(--tp-subtext)]">
                    P{player.seatIndex + 1}
                  </span>
                  <span className="truncate font-medium text-[var(--tp-text)]">
                    {player.displayName}
                  </span>
                  {isSelf && (
                    <span className="shrink-0 font-mono-typing text-[10px] font-semibold text-[var(--tp-text)]">
                      [you]
                    </span>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-3 font-mono-typing tabular-nums">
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
                className="relative h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--tp-bg)]"
              >
                <div
                  style={{
                    backgroundColor: racerColor.hex,
                    transform: `scaleX(${scaleRatio})`,
                  }}
                  className="h-full w-full origin-left rounded-[2px] transition-transform duration-100 ease-linear"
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
