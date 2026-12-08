// Activity API Slice
// The admin activity log (backend modules/activity): every change staff made
// in the console, newest first. Read only; nothing edits or deletes entries.

import { baseAPI } from '@/redux/api/base-api';
import type { ApiResponse } from '@/redux/services/types';

export interface ActivityEntry {
  id: string;
  at: string;
  by: { id: string; name: string; email: string | null; role: string | null };
  /** `<Controller>.<handler>` on the backend. */
  action: string;
  /** What they did, e.g. "Approved store". */
  label: string;
  /** Console area: the permission grid's row (vendors, products, settings …). */
  area: string;
  target: {
    type: string | null;
    id: string | null;
    name: string | null;
  } | null;
  /** A reason, a new status, or `fields` an edit sent. */
  details: Record<string, unknown> | null;
}

export interface ActivityPage {
  items: ActivityEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface ActivityPerson {
  id: string;
  name: string;
  email: string | null;
  last_at: string;
  count: number;
}

export interface ActivityFilters {
  actor?: string;
  area?: string;
  target?: string;
  from?: string;
  limit?: number;
}

export const activityApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    getActivity: builder.query<ApiResponse<ActivityPage>, ActivityFilters>({
      query: ({ actor, area, target, from, limit = 30 }) => ({
        url: '/admin/activity',
        method: 'GET',
        params: {
          ...(actor ? { actor } : {}),
          ...(area ? { area } : {}),
          ...(target ? { target } : {}),
          ...(from ? { from } : {}),
          limit,
        },
      }),
    }),
    getActivityPeople: builder.query<ApiResponse<ActivityPerson[]>, void>({
      query: () => ({ url: '/admin/activity/people', method: 'GET' }),
    }),
  }),
});

export const { useGetActivityQuery, useGetActivityPeopleQuery } =
  activityApiSlice;
