'use client';

// Settings History Sheet - Organism
// Who changed which setting, when, and from what to what. Opens on the
// current tab's changes; "All settings" widens it to every tab. Read only:
// nobody can edit or remove an entry.

import React, { useState } from 'react';
import { ArrowRight, History, X } from 'lucide-react';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  useGetSettingsHistoryQuery,
  type SettingsHistoryChange,
  type SettingsHistoryEntry,
} from '@/redux/services/settings/settings.api-slice';
import type { SettingsTab } from '../lib/settings-tabs';
import {
  formatSettingValue,
  formatWhen,
  historyKeysForTab,
  initials,
  orderChanges,
  settingLabel,
  tabLabelForKey,
  tokenPackLines,
} from '../lib/settings-history';

const PAGE = 20;
const MAX = 100;

type Scope = 'tab' | 'all';

interface SettingsHistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: SettingsTab;
}

export const SettingsHistorySheet = ({
  open,
  onOpenChange,
  tab,
}: SettingsHistorySheetProps) => {
  const [scope, setScope] = useState<Scope>('tab');
  const [limit, setLimit] = useState(PAGE);

  const { data, isLoading, isFetching, isError, refetch } =
    useGetSettingsHistoryQuery(
      { keys: scope === 'tab' ? historyKeysForTab(tab) : undefined, limit },
      { skip: !open }
    );
  const page = data?.data;
  const items = page?.items ?? [];
  const total = page?.total ?? 0;

  const pickScope = (next: Scope) => {
    setScope(next);
    setLimit(PAGE);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) pickScope('tab');
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col overflow-hidden p-0 sm:!top-6 sm:!bottom-6 sm:!right-6 sm:!h-[calc(100vh-3rem)] sm:max-w-lg sm:rounded-[15px] !bg-white dark:!bg-card border [&>button:last-of-type]:hidden"
      >
        <div className="border-b px-5 pb-4 pt-5 dark:border-white/10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="flex items-center gap-2 text-base font-semibold text-grey-black dark:text-white">
                <History className="size-4" aria-hidden />
                Settings history
              </SheetTitle>
              <SheetDescription className="mt-1 text-xs text-grey3 dark:text-gray-400">
                Every saved change, who made it and what it was before. Entries
                can&rsquo;t be edited or removed.
              </SheetDescription>
            </div>
            <SheetClose
              className="cursor-pointer rounded-lg p-1.5 text-grey3 hover:bg-muted"
              aria-label="Close"
            >
              <X className="size-4" />
            </SheetClose>
          </div>

          <div
            role="tablist"
            aria-label="Which settings"
            className="mt-4 inline-flex rounded-lg bg-muted p-1 text-xs font-medium"
          >
            {(
              [
                ['tab', tab.label],
                ['all', 'All settings'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={scope === value}
                onClick={() => pickScope(value)}
                className={cn(
                  'cursor-pointer rounded-md px-3 py-1.5 transition-colors',
                  scope === value
                    ? 'bg-white text-grey-black shadow-sm dark:bg-white/10 dark:text-white'
                    : 'text-grey3 hover:text-grey-black dark:text-gray-400 dark:hover:text-white'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {isLoading ? (
            <HistorySkeleton />
          ) : isError ? (
            <div className="py-12 text-center">
              <p className="text-sm text-grey-black dark:text-white">
                We couldn&rsquo;t load the history.
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={refetch}
              >
                Try again
              </Button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-grey-black dark:text-white">
                No changes recorded yet
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs text-grey3 dark:text-gray-400">
                From now on, every save
                {scope === 'tab' ? ` on ${tab.label}` : ''} shows here with who
                made it.
              </p>
            </div>
          ) : (
            <ol className="relative space-y-5">
              {items.map((entry, i) => (
                <HistoryEntry
                  key={entry.id}
                  entry={entry}
                  showTab={scope === 'all'}
                  isLast={i === items.length - 1}
                />
              ))}
            </ol>
          )}

          {items.length > 0 && items.length < total && (
            <div className="mt-6 text-center">
              {limit < MAX ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isFetching}
                  onClick={() => setLimit((n) => Math.min(MAX, n + PAGE))}
                >
                  {isFetching ? 'Loading…' : 'Show older changes'}
                </Button>
              ) : (
                <p className="text-xs text-grey3 dark:text-gray-400">
                  Showing the latest {MAX} of {total} saves.
                </p>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

const HistoryEntry = ({
  entry,
  showTab,
  isLast,
}: {
  entry: SettingsHistoryEntry;
  showTab: boolean;
  isLast: boolean;
}) => (
  <li className="relative flex gap-3">
    {!isLast && (
      <span
        aria-hidden
        className="absolute left-[15px] top-9 bottom-[-20px] w-px bg-border dark:bg-white/10"
      />
    )}
    <span
      aria-hidden
      className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary"
    >
      {initials(entry.by.name)}
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-sm text-grey-black dark:text-white">
        <span className="font-semibold">{entry.by.name}</span>
        <span className="text-grey3 dark:text-gray-400">
          {entry.source === 'token_price_refresh'
            ? ' refreshed the token price'
            : ` changed ${entry.changes.length} setting${entry.changes.length === 1 ? '' : 's'}`}
        </span>
      </p>
      <p className="text-xs text-grey3 dark:text-gray-400">
        {formatWhen(entry.at)}
        {entry.by.email && entry.by.email !== entry.by.name
          ? ` · ${entry.by.email}`
          : ''}
      </p>
      <ul className="mt-2.5 space-y-2 rounded-lg border bg-muted/40 p-3 dark:border-white/10">
        {orderChanges(entry.changes).map((change) => (
          <ChangeRow key={change.key} change={change} showTab={showTab} />
        ))}
      </ul>
    </div>
  </li>
);

const ChangeRow = ({
  change,
  showTab,
}: {
  change: SettingsHistoryChange;
  showTab: boolean;
}) => {
  const tabLabel = showTab ? tabLabelForKey(change.key) : null;
  const isPacks = change.key === 'token_packs';

  return (
    <li className="text-xs">
      <p className="font-medium text-grey-black dark:text-white">
        {settingLabel(change.key)}
        {tabLabel && (
          <span className="ml-1.5 font-normal text-grey3 dark:text-gray-400">
            · {tabLabel}
          </span>
        )}
      </p>
      <p className="mt-0.5 flex flex-wrap items-center gap-1.5">
        <span className="text-grey3 line-through decoration-grey3/40 dark:text-gray-400">
          {formatSettingValue(change.key, change.from)}
        </span>
        <ArrowRight className="size-3 shrink-0 text-grey3" aria-hidden />
        <span className="font-semibold text-grey-black dark:text-white">
          {formatSettingValue(change.key, change.to)}
        </span>
      </p>
      {isPacks && <PackDiff from={change.from} to={change.to} />}
    </li>
  );
};

/** Token packs are a list, so show the packs as they were and as they are. */
const PackDiff = ({ from, to }: { from: unknown; to: unknown }) => {
  const before = tokenPackLines(from);
  const after = tokenPackLines(to);
  return (
    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {(
        [
          ['Before', before],
          ['After', after],
        ] as const
      ).map(([label, lines]) => (
        <div key={label} className="rounded-md bg-white p-2 dark:bg-white/5">
          <p className="text-[11px] font-medium text-grey3">{label}</p>
          {lines.length ? (
            <ul className="mt-1 space-y-0.5 text-grey-black dark:text-gray-200">
              {lines.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-grey3">No packs</p>
          )}
        </div>
      ))}
    </div>
  );
};

const HistorySkeleton = () => (
  <div className="space-y-5">
    {[0, 1, 2].map((i) => (
      <div key={i} className="flex gap-3">
        <Skeleton className="size-8 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-14 w-full" />
        </div>
      </div>
    ))}
  </div>
);
