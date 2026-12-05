import { usePreferences } from '@/context/PreferencesContext';
import { useTypingClockSnapshot } from '@/hooks/useTypingClockStore';

const TypingLiveHud = () => {
  const snapshot = useTypingClockSnapshot();
  const { preferences } = usePreferences();

  if (snapshot.status === 'idle') {
    return <div aria-live="off" className="mb-2 min-h-8" />;
  }

  const progressLabel =
    snapshot.mode === 'time'
      ? `${snapshot.remainingSeconds ?? 0}`
      : `${Math.min(snapshot.wordIndex, snapshot.totalWords)}/${snapshot.totalWords}`;

  return (
    <div
      aria-live="off"
      className="mb-2 flex min-h-8 items-center gap-6 font-mono-typing text-xl"
    >
      <span className="font-semibold text-[var(--tp-accent)]">{progressLabel}</span>

      {preferences.showLiveWpm && (
        <span className="text-base text-[var(--tp-text)]">
          <strong>{snapshot.wpm}</strong>{' '}
          <span className="text-xs text-[var(--tp-subtext)]">wpm</span>
        </span>
      )}

      {preferences.showLiveAccuracy && (
        <span className="text-base text-[var(--tp-text)]">
          <strong>{snapshot.accuracy}%</strong>{' '}
          <span className="text-xs text-[var(--tp-subtext)]">acc</span>
        </span>
      )}
    </div>
  );
};

export default TypingLiveHud;

