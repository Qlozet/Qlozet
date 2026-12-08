'use client';

// Activity Filters - Organism
// Narrow the log by person, console area and period.

import React from 'react';
import { RotateCw } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { RESOURCE_LABELS } from '@/lib/access';
import type { ActivityPerson } from '@/redux/services/activity/activity.api-slice';
import { PERIODS } from '../lib/activity-format';

const ALL = 'all';

// The areas staff actually change things in; the rest are read-only rows.
const AREAS = [
  'vendors',
  'products',
  'customers',
  'orders',
  'tickets',
  'payments',
  'blogs',
  'notifications',
  'admin-management',
  'settings',
] as const;

export interface ActivityFilterState {
  actor: string;
  area: string;
  period: string;
}

interface ActivityFiltersProps {
  value: ActivityFilterState;
  people: ActivityPerson[];
  isRefreshing?: boolean;
  onChange: (next: ActivityFilterState) => void;
  onRefresh: () => void;
}

const triggerClass =
  'h-9 w-full bg-white text-xs sm:w-[180px] dark:bg-card border-gray-200 dark:border-white/10 dark:text-gray-200';

export const ActivityFilters = ({
  value,
  people,
  isRefreshing,
  onChange,
  onRefresh,
}: ActivityFiltersProps) => {
  const set = (patch: Partial<ActivityFilterState>) =>
    onChange({ ...value, ...patch });
  const isFiltered =
    value.actor !== ALL || value.area !== ALL || value.period !== '30';

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <Select value={value.actor} onValueChange={(actor) => set({ actor })}>
        <SelectTrigger className={triggerClass} aria-label="Person">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Everyone</SelectItem>
          {people.map((person) => (
            <SelectItem key={person.id} value={person.id}>
              {person.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={value.area} onValueChange={(area) => set({ area })}>
        <SelectTrigger className={triggerClass} aria-label="Area">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All areas</SelectItem>
          {AREAS.map((area) => (
            <SelectItem key={area} value={area}>
              {RESOURCE_LABELS[area]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={value.period} onValueChange={(period) => set({ period })}>
        <SelectTrigger className={triggerClass} aria-label="Period">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PERIODS.map((period) => (
            <SelectItem key={period.value} value={period.value}>
              {period.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex items-center gap-2 sm:ml-auto">
        {isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange({ actor: ALL, area: ALL, period: '30' })}
          >
            Clear filters
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
        >
          <RotateCw className={isRefreshing ? 'animate-spin' : undefined} />
          Refresh
        </Button>
      </div>
    </div>
  );
};

export const ALL_FILTER = ALL;
