import { useState } from 'react';
import { useTestHistory, useUserStats } from '@/api/routes/TypingAPI';
import PageLoader from '@/components/layout/PageLoader';
import StatsOverviewCards from '@/components/stats/StatsOverviewCards';
import TestHistoryTable from '@/components/stats/TestHistoryTable';
import WpmHistoryChart from '@/components/stats/WpmHistoryChart';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import type { TypingMode } from '@/types';

const ProfileStatsPage = () => {
  const { user } = useAuth();
  const [modeFilter, setModeFilter] = useState<TypingMode | undefined>(undefined);
  const { stats, isLoading: statsLoading } = useUserStats(Boolean(user));
  const { results, isLoading: historyLoading } = useTestHistory(Boolean(user), {
    limit: 25,
    offset: 0,
    mode: modeFilter,
  });

  if (statsLoading || historyLoading || !stats) {
    return <PageLoader />;
  }

  return (
    <main className="mx-auto w-full max-w-[1160px] space-y-6 px-6 py-8 sm:px-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--tp-text)]">{user?.username}</h1>
          <p className="text-sm text-[var(--tp-subtext)]">{user?.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { label: 'All', value: undefined },
              { label: 'Time', value: 'time' },
              { label: 'Words', value: 'words' },
              { label: 'Quote', value: 'quote' },
              { label: 'Pit Race', value: 'race' },
            ] as const
          ).map((option) => (
            <Button
              key={option.label}
              size="sm"
              variant={modeFilter === option.value ? 'default' : 'secondary'}
              onClick={() => setModeFilter(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      <StatsOverviewCards stats={stats} />
      <WpmHistoryChart results={results} />
      <TestHistoryTable results={results} />
    </main>
  );
};

export default ProfileStatsPage;

