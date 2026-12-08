'use client';

// Activity Feed - Organism
// The log itself, grouped by day, with a quiet "Show older" at the foot.

import React from 'react';
import { AlertCircle, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ActivityEntry } from '@/redux/services/activity/activity.api-slice';
import { ActivityRow } from '../molecules/activity-row';
import { groupByDay } from '../lib/activity-format';

interface ActivityFeedProps {
  entries: ActivityEntry[];
  total: number;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  isFiltered?: boolean;
  canShowMore: boolean;
  showPerson: boolean;
  onShowMore: () => void;
  onRetry: () => void;
  onPickPerson: (id: string) => void;
}

const card =
  'rounded-xl bg-white custom-card-shadow border dark:border-white/10 dark:bg-card';

export const ActivityFeed = ({
  entries,
  total,
  isLoading,
  isFetching,
  isError,
  isFiltered,
  canShowMore,
  showPerson,
  onShowMore,
  onRetry,
  onPickPerson,
}: ActivityFeedProps) => {
  if (isLoading) {
    return (
      <div className={`${card} divide-y dark:divide-white/10`}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex gap-3 px-5 py-4">
            <Skeleton className="size-8 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-3/5" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className={`${card} p-8 text-center`}>
        <AlertCircle className="mx-auto size-6 text-error" />
        <p className="mt-3 text-sm font-medium text-grey-black dark:text-white">
          We couldn&rsquo;t load the activity log.
        </p>
        <Button variant="outline" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      </div>
    );
  }

  if (!entries.length) {
    return (
      <div className={`${card} px-6 py-14 text-center`}>
        <History className="mx-auto size-6 text-grey3" />
        <p className="mt-3 text-sm font-medium text-grey-black dark:text-white">
          {isFiltered ? 'Nothing matches these filters' : 'No activity yet'}
        </p>
        <p className="mx-auto mt-1 max-w-sm text-xs text-grey3 dark:text-gray-400">
          {isFiltered
            ? 'Try another person, area or a longer period.'
            : 'Every change made in the console from now on shows here, with who made it.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groupByDay(entries).map((group) => (
        <section key={group.heading} aria-label={group.heading}>
          <h2 className="mb-2 px-1 text-xs font-semibold text-grey3 dark:text-gray-400">
            {group.heading}
          </h2>
          <ol className={`${card} divide-y dark:divide-white/10`}>
            {group.entries.map((entry) => (
              <ActivityRow
                key={entry.id}
                entry={entry}
                showPerson={showPerson}
                onPickPerson={onPickPerson}
              />
            ))}
          </ol>
        </section>
      ))}

      <div className="text-center">
        {canShowMore ? (
          <Button
            variant="outline"
            size="sm"
            disabled={isFetching}
            onClick={onShowMore}
          >
            {isFetching ? 'Loading…' : 'Show older'}
          </Button>
        ) : (
          <p className="text-xs text-grey3 dark:text-gray-400">
            {entries.length < total
              ? `Showing the latest ${entries.length} of ${total}. Narrow the filters to see further back.`
              : `${total} change${total === 1 ? '' : 's'}${isFiltered ? ' match' : ''}.`}
          </p>
        )}
      </div>
    </div>
  );
};
