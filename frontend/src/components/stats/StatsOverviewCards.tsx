import { Card } from '@/components/ui/card';
import type { UserStatsSummary } from '@/types';
import { formatTypingDuration } from '@/utils/user';

interface Props {
  stats: UserStatsSummary;
}

const FEATURED_PB_KEYS = [
  { key: 'time:15', label: '15s' },
  { key: 'time:30', label: '30s' },
  { key: 'time:60', label: '60s' },
  { key: 'words:10', label: '10w' },
  { key: 'words:25', label: '25w' },
  { key: 'words:50', label: '50w' },
] as const;

const StatsOverviewCards = ({ stats }: Props) => (
  <div className="space-y-6">
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <Card>
        <p className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">Best WPM</p>
        <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--tp-accent)] sm:text-3xl">
          {Math.round(stats.bestWpm)}
        </p>
      </Card>
      <Card>
        <p className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">Average WPM</p>
        <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--tp-text)] sm:text-3xl">
          {Math.round(stats.avgWpm)}
        </p>
      </Card>
      <Card>
        <p className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">Avg Accuracy</p>
        <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--tp-text)] sm:text-3xl">
          {stats.avgAccuracy.toFixed(1)}%
        </p>
      </Card>
      <Card>
        <p className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">
          Races Won / Played
        </p>
        <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[var(--tp-text)] sm:text-3xl">
          {stats.racesWon}{' '}
          <span className="font-mono-typing text-base text-[var(--tp-subtext)]">
            / {stats.racesPlayed}
          </span>
        </p>
      </Card>
    </div>

    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--tp-subtext)]">
          Personal Bests Matrix
        </h2>
        <span className="font-mono-typing text-xs text-[var(--tp-subtext)]">
          {stats.testsCompleted} tests completed • {formatTypingDuration(stats.totalTimeTypingMs)} typed
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
        {FEATURED_PB_KEYS.map((slot) => {
          const entry = stats.personalBests[slot.key];
          return (
            <div
              key={slot.key}
              className="rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3 text-center"
            >
              <p className="text-xs text-[var(--tp-subtext)]">{slot.label}</p>
              <p className="mt-1 font-mono-typing text-2xl font-bold text-[var(--tp-text)]">
                {entry ? Math.round(entry.wpm) : '—'}
              </p>
              <p className="text-xs text-[var(--tp-subtext)]">
                {entry ? `${entry.accuracy.toFixed(0)}%` : ''}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  </div>
);

export default StatsOverviewCards;

