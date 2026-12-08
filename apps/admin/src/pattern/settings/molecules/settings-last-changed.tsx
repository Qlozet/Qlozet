'use client';

// Settings Last Changed - Molecule
// One line at the top of each tab: who last changed something on it and
// when, with the way into the full history.

import React from 'react';
import { History } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useGetSettingsHistoryQuery } from '@/redux/services/settings/settings.api-slice';
import { formatWhen } from '../lib/settings-history';

interface SettingsLastChangedProps {
  keys: string[];
  onOpenHistory: () => void;
}

export const SettingsLastChanged = ({
  keys,
  onOpenHistory,
}: SettingsLastChangedProps) => {
  const { data, isLoading, isError } = useGetSettingsHistoryQuery({
    keys,
    limit: 1,
  });
  const last = data?.data?.items?.[0];

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-grey3 dark:text-gray-400">
      <span className="inline-flex items-center gap-1.5">
        <History className="size-3.5 shrink-0" aria-hidden />
        {isLoading ? (
          <Skeleton className="h-3.5 w-48" />
        ) : isError ? (
          'History unavailable right now'
        ) : last ? (
          <span>
            Last changed by{' '}
            <span className="font-medium text-grey-black dark:text-white">
              {last.by.name}
            </span>{' '}
            · {formatWhen(last.at)}
          </span>
        ) : (
          'No changes recorded yet'
        )}
      </span>
      <button
        type="button"
        onClick={onOpenHistory}
        className="cursor-pointer font-medium text-primary underline-offset-4 hover:underline"
      >
        View history
      </button>
    </div>
  );
};
