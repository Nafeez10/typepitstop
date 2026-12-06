import { AlignLeft, Gauge } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';

const RaceIndicatorToggle = () => {
  const { raceIndicatorMode, setRaceIndicatorMode, trackPosition, setTrackPosition } =
    usePreferences();

  return (
    <div className="flex flex-wrap items-center gap-2 font-mono-typing text-[11px]">
      <div
        role="group"
        aria-label="Race progress indicator mode"
        className="inline-flex items-center rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg)] p-0.5"
      >
        <button
          type="button"
          onClick={() => setRaceIndicatorMode('words')}
          aria-pressed={raceIndicatorMode === 'words'}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] ${
            raceIndicatorMode === 'words'
              ? 'bg-[var(--tp-bg-subtle)] font-semibold text-[var(--tp-text)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <AlignLeft
            className={`h-3 w-3 ${
              raceIndicatorMode === 'words' ? 'text-[var(--tp-accent)]' : ''
            }`}
            aria-hidden="true"
          />
          in-words
        </button>
        <button
          type="button"
          onClick={() => setRaceIndicatorMode('percentage')}
          aria-pressed={raceIndicatorMode === 'percentage'}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] px-2.5 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)] ${
            raceIndicatorMode === 'percentage'
              ? 'bg-[var(--tp-bg-subtle)] font-semibold text-[var(--tp-text)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <Gauge
            className={`h-3 w-3 ${
              raceIndicatorMode === 'percentage' ? 'text-[var(--tp-accent)]' : ''
            }`}
            aria-hidden="true"
          />
          telemetry bar
        </button>
      </div>

      {raceIndicatorMode === 'percentage' && (
        <button
          type="button"
          onClick={() => setTrackPosition(trackPosition === 'top' ? 'bottom' : 'top')}
          className="cursor-pointer rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg)] px-2.5 py-1 text-[var(--tp-subtext)] transition-colors hover:border-[var(--tp-accent)] hover:text-[var(--tp-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)]"
        >
          pos: <span className="font-semibold text-[var(--tp-text)]">{trackPosition}</span>
        </button>
      )}
    </div>
  );
};

export default RaceIndicatorToggle;
