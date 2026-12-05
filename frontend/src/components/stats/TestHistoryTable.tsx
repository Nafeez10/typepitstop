import { Award } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { TypingResultRecord } from '@/types';

interface Props {
  results: TypingResultRecord[];
}

const TestHistoryTable = ({ results }: Props) => (
  <Card className="overflow-x-auto">
    <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[var(--tp-subtext)]">
      Recent Tests & Races
    </h2>

    {results.length === 0 ? (
      <p className="py-6 text-center text-sm text-[var(--tp-subtext)]">
        No completed runs recorded yet. Complete a solo test or pit race to see your history.
      </p>
    ) : (
      <table className="w-full text-left font-mono-typing text-sm">
        <thead>
          <tr className="border-b border-[var(--tp-border)] text-xs text-[var(--tp-subtext)]">
            <th className="py-2 pr-4">WPM</th>
            <th className="py-2 pr-4">Raw</th>
            <th className="py-2 pr-4">Accuracy</th>
            <th className="py-2 pr-4">Mode</th>
            <th className="py-2 pr-4">Duration</th>
            <th className="py-2">Date</th>
          </tr>
        </thead>
        <tbody>
          {results.map((record) => (
            <tr key={record.id} className="border-b border-[var(--tp-border)]/50">
              <td className="py-2.5 pr-4 font-bold text-[var(--tp-accent)]">
                <span className="inline-flex items-center gap-1.5">
                  {Math.round(record.wpm)}
                  {record.isPersonalBest && (
                    <Award className="h-3.5 w-3.5" aria-label="Personal Best" />
                  )}
                </span>
              </td>
              <td className="py-2.5 pr-4 text-[var(--tp-text)]">{Math.round(record.rawWpm)}</td>
              <td className="py-2.5 pr-4 text-[var(--tp-text)]">{record.accuracy.toFixed(1)}%</td>
              <td className="py-2.5 pr-4 text-xs text-[var(--tp-subtext)]">
                {record.mode} {record.modeValue}
              </td>
              <td className="py-2.5 pr-4 text-xs text-[var(--tp-subtext)]">
                {(record.durationMs / 1000).toFixed(1)}s
              </td>
              <td className="py-2.5 text-xs text-[var(--tp-subtext)]">
                {new Date(record.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </Card>
);

export default TestHistoryTable;

