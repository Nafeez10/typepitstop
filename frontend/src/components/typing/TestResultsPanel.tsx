import { Award, RotateCcw } from 'lucide-react';
import WpmTimelineChart from '@/components/stats/WpmTimelineChart';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { TypingFinishSnapshot } from '@/hooks/useTypingEngine';

interface Props {
  summary: TypingFinishSnapshot;
  isPersonalBest?: boolean;
  isAuthenticated: boolean;
  isSaving?: boolean;
  onRestart: () => void;
}

const TestResultsPanel = ({
  summary,
  isPersonalBest = false,
  isAuthenticated,
  isSaving = false,
  onRestart,
}: Props) => (
  <Card className="w-full space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-baseline gap-8">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">wpm</p>
          <div className="flex items-center gap-2">
            <p className="font-mono-typing text-5xl font-bold text-[var(--tp-accent)]">
              {Math.round(summary.wpm)}
            </p>
            {isPersonalBest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--tp-accent)] px-2.5 py-0.5 text-xs font-bold text-[var(--tp-accent-text)]">
                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                New PB
              </span>
            )}
          </div>
        </div>

        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--tp-subtext)]">acc</p>
          <p className="font-mono-typing text-5xl font-bold text-[var(--tp-text)]">
            {summary.accuracy.toFixed(1)}%
          </p>
        </div>
      </div>

      <Button onClick={onRestart} size="lg">
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Next Test
      </Button>
    </div>

    <WpmTimelineChart timeline={summary.wpmTimeline} />

    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div className="rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3">
        <p className="text-xs text-[var(--tp-subtext)]">raw wpm</p>
        <p className="font-mono-typing text-xl font-semibold text-[var(--tp-text)]">
          {Math.round(summary.rawWpm)}
        </p>
      </div>
      <div className="rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3">
        <p className="text-xs text-[var(--tp-subtext)]">consistency</p>
        <p className="font-mono-typing text-xl font-semibold text-[var(--tp-text)]">
          {summary.consistency.toFixed(0)}%
        </p>
      </div>
      <div className="rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3">
        <p className="text-xs text-[var(--tp-subtext)]">characters</p>
        <p className="font-mono-typing text-sm font-semibold text-[var(--tp-text)]">
          <span title="Correct">{summary.correctChars}</span>/
          <span title="Incorrect" className="text-[var(--tp-error)]">
            {summary.incorrectChars}
          </span>
          /<span title="Extra">{summary.extraChars}</span>/
          <span title="Missed">{summary.missedChars}</span>
        </p>
      </div>
      <div className="rounded-lg border border-[var(--tp-border)] bg-[var(--tp-bg)] p-3">
        <p className="text-xs text-[var(--tp-subtext)]">time</p>
        <p className="font-mono-typing text-xl font-semibold text-[var(--tp-text)]">
          {(summary.durationMs / 1000).toFixed(1)}s
        </p>
      </div>
    </div>

    <p className="text-xs text-[var(--tp-subtext)]">
      {isAuthenticated
        ? isSaving
          ? 'Saving result to your profile...'
          : 'Result saved to your profile history.'
        : 'Sign in to permanently store your typing stats and track personal bests across devices.'}
    </p>
  </Card>
);

export default TestResultsPanel;

