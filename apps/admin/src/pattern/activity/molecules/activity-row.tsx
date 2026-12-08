'use client';

// Activity Row - Molecule
// One change: who did what to which record, when, and the small print
// (a reason, the fields an edit touched).

import React from 'react';
import Link from 'next/link';
import type { ActivityEntry } from '@/redux/services/activity/activity.api-slice';
import { initials } from '@/pattern/settings/lib/settings-history';
import {
  areaLabel,
  detailLines,
  targetFallback,
  targetHref,
  timeOf,
} from '../lib/activity-format';

interface ActivityRowProps {
  entry: ActivityEntry;
  /** Hide the person's name when the feed is already filtered to them. */
  showPerson?: boolean;
  onPickPerson?: (id: string) => void;
}

export const ActivityRow = ({
  entry,
  showPerson = true,
  onPickPerson,
}: ActivityRowProps) => {
  const href = targetHref(entry.target);
  const targetText = entry.target?.name || targetFallback(entry.target);
  const lines = detailLines(entry);

  return (
    <li className="flex gap-3 px-4 py-3.5 sm:px-5">
      <span
        aria-hidden
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary"
      >
        {initials(entry.by.name)}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm leading-relaxed text-grey-black dark:text-white">
            {showPerson && (
              <>
                <button
                  type="button"
                  onClick={() => onPickPerson?.(entry.by.id)}
                  className="cursor-pointer font-semibold hover:underline"
                  title={`Show only ${entry.by.name}`}
                >
                  {entry.by.name}
                </button>{' '}
              </>
            )}
            <span className="text-grey3 dark:text-gray-400">
              {showPerson
                ? entry.label.charAt(0).toLowerCase() + entry.label.slice(1)
                : entry.label}
            </span>
            {targetText && (
              <>
                {' '}
                {href ? (
                  <Link
                    href={href}
                    className="font-medium text-primary hover:underline"
                  >
                    {targetText}
                  </Link>
                ) : (
                  <span className="font-medium">{targetText}</span>
                )}
              </>
            )}
          </p>
          <time
            dateTime={entry.at}
            className="shrink-0 pt-0.5 text-xs tabular-nums text-grey3 dark:text-gray-400"
          >
            {timeOf(entry.at)}
          </time>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-grey3 dark:text-gray-400">
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
            {areaLabel(entry.area)}
          </span>
          {entry.by.role && <span>{entry.by.role}</span>}
        </div>

        {lines.length > 0 && (
          <dl className="mt-2 space-y-1 rounded-lg bg-muted/50 px-3 py-2 text-xs">
            {lines.map((line) => (
              <div key={line.label} className="flex gap-2">
                <dt className="shrink-0 text-grey3 dark:text-gray-400">
                  {line.label}
                </dt>
                <dd className="min-w-0 break-words text-grey-black dark:text-gray-200">
                  {line.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </li>
  );
};
