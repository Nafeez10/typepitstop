import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Flag, RotateCcw, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StorageKeys } from '@/enum/StorageKeys';

interface Props {
  onDismiss?: () => void;
}

const PREVIEW_WORDS = ['fast', 'pitstop', 'sprint', 'rhythm', 'track'] as const;

const readRaceIntroShown = (): boolean => {
  try {
    return window.sessionStorage.getItem(StorageKeys.RACE_INTRO_SHOWN) === 'true';
  } catch {
    return false;
  }
};

const markRaceIntroShown = (): void => {
  try {
    window.sessionStorage.setItem(StorageKeys.RACE_INTRO_SHOWN, 'true');
  } catch {
    // Ignore storage failures in restricted browsing contexts
  }
};

const RaceIntroModal = ({ onDismiss }: Props) => {
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  const [shouldShow, setShouldShow] = useState<boolean>(() => !readRaceIntroShown());
  const [previewMode, setPreviewMode] = useState<'telemetry' | 'in-words'>('in-words');
  const [sprintTick, setSprintTick] = useState<number>(12);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !shouldShow) {
      return;
    }

    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      dialog.setAttribute('open', '');
    }
  }, [shouldShow]);

  useEffect(() => {
    if (!shouldShow) {
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setSprintTick(28);
      return;
    }

    const intervalId = window.setInterval(() => {
      setSprintTick((previousTick) => (previousTick >= 36 ? 0 : previousTick + 1));
    }, 150);

    return () => window.clearInterval(intervalId);
  }, [shouldShow]);

  const closeDialogSafely = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      if (typeof dialog.close === 'function') {
        if (dialog.open) {
          dialog.close();
        }
      } else {
        dialog.removeAttribute('open');
      }
    }
  };

  const handleDismiss = () => {
    markRaceIntroShown();
    closeDialogSafely();
    setShouldShow(false);
    onDismiss?.();
  };

  const handleTryRace = () => {
    markRaceIntroShown();
    closeDialogSafely();
    setShouldShow(false);
    navigate('/race');
  };

  if (!shouldShow) {
    return null;
  }

  const progressFraction = Math.min(1, sprintTick / 32);
  const selfProgressPct = Math.round(18 + progressFraction * 82);
  const opponentProgressPct = Math.round(12 + Math.min(1, progressFraction * 0.88) * 76);
  const selfWpm = Math.round(64 + progressFraction * 44);
  const opponentWpm = Math.round(58 + Math.min(1, progressFraction * 0.9) * 33);
  const activePreviewWordIndex = Math.min(PREVIEW_WORDS.length - 1, Math.floor(sprintTick / 6));
  const opponentWordIndex = Math.min(PREVIEW_WORDS.length - 1, Math.floor(sprintTick / 8));

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        handleDismiss();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          handleDismiss();
        }
      }}
      className="tp-animated-dialog m-auto w-[calc(100%-2rem)] max-w-[560px] rounded-2xl border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] p-6 text-[var(--tp-text)] shadow-2xl sm:p-7"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--tp-border)] pb-4">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-2 font-mono-typing text-[11px] uppercase tracking-[0.16em] text-[var(--tp-subtext)]">
            <span className="h-1.5 w-1.5 bg-[var(--tp-accent)]" aria-hidden="true" />
            NEW · 4-PLAYER PIT RACE
          </p>
          <h2 id={titleId} className="font-display text-xl font-semibold tracking-tight text-[var(--tp-text)] sm:text-2xl">
            Race your friends live.
          </h2>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Close race introduction"
          className="cursor-pointer rounded-md p-1.5 text-[var(--tp-subtext)] transition-colors hover:bg-[var(--tp-bg)] hover:text-[var(--tp-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tp-accent)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <p id={descriptionId} className="mt-4 text-sm leading-relaxed text-[var(--tp-subtext)]">
        Launch an instant Pit Room, share a 6-character code or link, and sprint head-to-head on
        the exact same passage with live opponent tracking.
      </p>

      {/* Interactive Live Preview Console */}
      <div className="mt-5 rounded-xl border border-[var(--tp-border)] bg-[var(--tp-bg)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Preview indicator style"
            className="inline-flex rounded-md border border-[var(--tp-border)] bg-[var(--tp-bg-subtle)] p-0.5 font-mono-typing text-[11px]"
          >
            <button
              type="button"
              onClick={() => setPreviewMode('telemetry')}
              aria-pressed={previewMode === 'telemetry'}
              className={`cursor-pointer rounded-[4px] px-2.5 py-1 transition-colors ${previewMode === 'telemetry'
                  ? 'bg-[var(--tp-bg)] font-semibold text-[var(--tp-text)]'
                  : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                }`}
            >
              telemetry bar
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('in-words')}
              aria-pressed={previewMode === 'in-words'}
              className={`cursor-pointer rounded-[4px] px-2.5 py-1 transition-colors ${previewMode === 'in-words'
                  ? 'bg-[var(--tp-bg)] font-semibold text-[var(--tp-text)]'
                  : 'text-[var(--tp-subtext)] hover:text-[var(--tp-text)]'
                }`}
            >
              in-words
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSprintTick(0)}
            className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 font-mono-typing text-[11px] text-[var(--tp-subtext)] transition-colors hover:text-[var(--tp-accent)]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            replay sprint
          </button>
        </div>

        {previewMode === 'telemetry' ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono-typing text-xs">
                <span className="flex items-center gap-2 font-semibold text-[var(--tp-text)]">
                  <span className="h-3 w-[3px] rounded-[1px] bg-[#f59e0b]" aria-hidden="true" />
                  P1 · You
                </span>
                <span className="text-[var(--tp-accent)]">{selfWpm} wpm</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--tp-bg-subtle)]">
                <div
                  style={{ width: `${selfProgressPct}%`, backgroundColor: '#f59e0b' }}
                  className="h-full rounded-[2px] transition-all duration-150 ease-linear"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono-typing text-xs">
                <span className="flex items-center gap-2 text-[var(--tp-subtext)]">
                  <span className="h-3 w-[3px] rounded-[1px] bg-[#22d3ee]" aria-hidden="true" />
                  P2 · Guest-4821
                </span>
                <span className="text-[var(--tp-subtext)]">{opponentWpm} wpm</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[var(--tp-bg-subtle)]">
                <div
                  style={{ width: `${opponentProgressPct}%`, backgroundColor: '#22d3ee' }}
                  className="h-full rounded-[2px] transition-all duration-150 ease-linear"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="pt-5 pb-1 font-mono-typing text-base">
            <div className="flex flex-wrap gap-x-3 gap-y-2">
              {PREVIEW_WORDS.map((word, wordIndex) => {
                const isCompleted = wordIndex < activePreviewWordIndex;
                const isActive = wordIndex === activePreviewWordIndex;
                const hasOpponentHere = wordIndex === opponentWordIndex;

                return (
                  <span key={word} className="relative inline-flex items-center">
                    {hasOpponentHere && (
                      <span
                        style={{ backgroundColor: '#22d3ee', color: '#111114' }}
                        className="absolute -top-4 left-1 rounded px-1 text-[9px] font-bold leading-[13px]"
                      >
                        G4
                      </span>
                    )}
                    {isActive && (
                      <span
                        className="mr-0.5 inline-block h-4 w-[2px] bg-[var(--tp-accent)]"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={
                        isCompleted ? 'text-[var(--tp-text)]' : 'text-[var(--tp-subtext)]'
                      }
                    >
                      {word}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <Button variant="secondary" onClick={handleDismiss}>
          Stay in Solo
        </Button>
        <Button onClick={handleTryRace}>
          <Flag className="h-4 w-4" aria-hidden="true" />
          Try Pit Race
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </dialog>
  );
};

export default RaceIntroModal;

