import { Award, ChevronRight, RotateCcw } from 'lucide-react';
import WpmTimelineChart from '@/components/stats/WpmTimelineChart';
import { Button } from '@/components/ui/button';
import type { TypingFinishSnapshot } from '@/hooks/useTypingEngine';

interface Props {
  summary: TypingFinishSnapshot;
  mode?: 'time' | 'words' | 'quote';
  modeValue?: number;
  isPersonalBest?: boolean;
  isAuthenticated: boolean;
  isSaving?: boolean;
  onRestart: () => void;
}

const TestResultsPanel = ({
  summary,
  mode = 'words',
  modeValue = 25,
  isPersonalBest = false,
  isAuthenticated,
  isSaving = false,
  onRestart,
}: Props) => (
  <div className="mx-auto w-full max-w-[1220px] space-y-6">
    <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[144px_1fr] lg:gap-5">
      <div className="flex flex-row gap-8 lg:flex-col lg:gap-5">
        <div>
          <p className="text-sm lowercase text-[var(--tp-subtext)]">wpm</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <p className="font-display text-4xl font-semibold leading-none tracking-tight tabular-nums text-[var(--tp-accent)] sm:text-[42px]">
              {Math.round(summary.wpm)}
            </p>
            {isPersonalBest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--tp-accent)] px-2 py-0.5 text-[10px] font-bold text-[var(--tp-accent-text)]">
                <Award className="h-3 w-3" aria-hidden="true" />
                PB
              </span>
            )}
          </div>
        </div>

        <div>
          <p className="text-sm lowercase text-[var(--tp-subtext)]">acc</p>
          <p className="mt-1 font-display text-4xl font-semibold leading-none tracking-tight tabular-nums text-[var(--tp-text)] sm:text-[42px]">
            {Math.round(summary.accuracy)}%
          </p>
        </div>
      </div>

      <WpmTimelineChart timeline={summary.wpmTimeline} />
    </div>

    <div className="grid grid-cols-2 gap-6 font-mono-typing sm:grid-cols-5">
      <div>
        <p className="text-xs text-[var(--tp-subtext)]">test type</p>
        <p className="mt-1 text-base font-semibold text-[var(--tp-text)]">
          {mode} {modeValue}
        </p>
      </div>
      <div>
        <p className="text-xs text-[var(--tp-subtext)]">raw</p>
        <p className="mt-1 text-2xl font-semibold text-[var(--tp-text)]">
          {Math.round(summary.rawWpm)}
        </p>
      </div>
      <div>
        <p className="text-xs text-[var(--tp-subtext)]">characters</p>
        <p className="mt-1 text-xl font-semibold text-[var(--tp-text)]">
          <span title="Correct">{summary.correctChars}</span>/
          <span title="Incorrect" className="text-[var(--tp-error)]">
            {summary.incorrectChars}
          </span>
          /<span title="Extra">{summary.extraChars}</span>/
          <span title="Missed">{summary.missedChars}</span>
        </p>
      </div>
      <div>
        <p className="text-xs text-[var(--tp-subtext)]">consistency</p>
        <p className="mt-1 text-2xl font-semibold text-[var(--tp-text)]">
          {summary.consistency.toFixed(0)}%
        </p>
      </div>
      <div>
        <p className="text-xs text-[var(--tp-subtext)]">time</p>
        <p className="mt-1 text-2xl font-semibold text-[var(--tp-text)]">
          {(summary.durationMs / 1000).toFixed(1)}s
        </p>
      </div>
    </div>

    <div className="flex flex-col items-center gap-3 pt-2">
      <div className="flex items-center gap-4">
        <Button onClick={onRestart} variant="ghost" size="lg" className="gap-2">
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          Next Test
          <RotateCcw className="h-3.5 w-3.5 text-[var(--tp-subtext)]" aria-hidden="true" />
        </Button>
      </div>

      <p className="text-xs text-[var(--tp-subtext)]">
        {isAuthenticated
          ? isSaving
            ? 'Saving result to your profile...'
            : 'Result saved to your profile history.'
          : 'Sign in to permanently store your typing stats and track personal bests across devices.'}
      </p>
    </div>
  </div>
);

export default TestResultsPanel;
