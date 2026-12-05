import { AlignLeft, Gauge } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';

const RaceIndicatorToggle = () => {
  const { raceIndicatorMode, setRaceIndicatorMode, trackPosition, setTrackPosition } =
    usePreferences();

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <div
        role="group"
        aria-label="Race progress indicator mode"
        className="inline-flex rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] p-1"
      >
        <button
          type="button"
          onClick={() => setRaceIndicatorMode('words')}
          aria-pressed={raceIndicatorMode === 'words'}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors cursor-pointer ${
            raceIndicatorMode === 'words'
              ? 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
          In-Words
        </button>
        <button
          type="button"
          onClick={() => setRaceIndicatorMode('percentage')}
          aria-pressed={raceIndicatorMode === 'percentage'}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors cursor-pointer ${
            raceIndicatorMode === 'percentage'
              ? 'bg-[var(--tp-accent)] text-[var(--tp-accent-text)]'
              : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
          }`}
        >
          <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
          Percentage Bar
        </button>
      </div>

      {raceIndicatorMode === 'percentage' && (
        <button
          type="button"
          onClick={() => setTrackPosition(trackPosition === 'top' ? 'bottom' : 'top')}
          className="rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] px-2.5 py-1 text-[var(--tp-subtext)] hover:text-[var(--tp-text)] cursor-pointer"
        >
          Position: <span className="font-semibold text-[var(--tp-text)]">{trackPosition}</span>
        </button>
      )}
    </div>
  );
};

export default RaceIndicatorToggle;

