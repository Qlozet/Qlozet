'use client';

// Activity Template
// The admin activity log: every change staff made in the console, who made
// it and when. Read only; entries can't be edited or removed by anyone.

import React, { useState } from 'react';
import {
  useGetActivityPeopleQuery,
  useGetActivityQuery,
} from '@/redux/services/activity/activity.api-slice';
import {
  ActivityFilters,
  ALL_FILTER,
  type ActivityFilterState,
} from '../organisms/activity-filters';
import { ActivityFeed } from '../organisms/activity-feed';
import { sinceFor } from '../lib/activity-format';

const PAGE = 30;
const MAX = 100;

export const ActivityTemplate = () => {
  const [filters, setFilters] = useState<ActivityFilterState>({
    actor: ALL_FILTER,
    area: ALL_FILTER,
    period: '30',
  });
  const [limit, setLimit] = useState(PAGE);

  const { data, isLoading, isFetching, isError, refetch } = useGetActivityQuery(
    {
      actor: filters.actor === ALL_FILTER ? undefined : filters.actor,
      area: filters.area === ALL_FILTER ? undefined : filters.area,
      from: sinceFor(filters.period),
      limit,
    },
    { refetchOnMountOrArgChange: true }
  );
  const { data: peopleData } = useGetActivityPeopleQuery();

  const page = data?.data;
  const entries = page?.items ?? [];
  const total = page?.total ?? 0;
  const isFiltered =
    filters.actor !== ALL_FILTER ||
    filters.area !== ALL_FILTER ||
    filters.period !== 'all';

  const changeFilters = (next: ActivityFilterState) => {
    setFilters(next);
    setLimit(PAGE);
  };

  return (
    <div className="w-full min-h-screen h-fit pb-10">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <p className="max-w-2xl text-sm text-grey3 dark:text-gray-400">
          Every change made in the console: store and listing decisions,
          customer and staff changes, tickets, settings and more. Entries
          can&rsquo;t be edited or removed, by anyone.
        </p>

        <ActivityFilters
          value={filters}
          people={peopleData?.data ?? []}
          isRefreshing={isFetching && !isLoading}
          onChange={changeFilters}
          onRefresh={refetch}
        />

        <ActivityFeed
          entries={entries}
          total={total}
          isLoading={isLoading}
          isFetching={isFetching}
          isError={isError}
          isFiltered={isFiltered}
          canShowMore={entries.length < total && limit < MAX}
          showPerson={filters.actor === ALL_FILTER}
          onShowMore={() => setLimit((n) => Math.min(MAX, n + PAGE))}
          onRetry={refetch}
          onPickPerson={(actor) => changeFilters({ ...filters, actor })}
        />
      </div>
    </div>
  );
};
