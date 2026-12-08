// How an activity entry reads: the sentence, the record it links to, the
// small print under it, and the day it is grouped under.

import { RESOURCE_LABELS, type ConsoleResource } from '@/lib/access';
import { APP_ROUTES } from '@/lib/routes';
import type { ActivityEntry } from '@/redux/services/activity/activity.api-slice';
import { settingLabel } from '@/pattern/settings/lib/settings-history';

export const areaLabel = (area: string): string =>
  area === 'other'
    ? 'Other'
    : (RESOURCE_LABELS[area as ConsoleResource] ?? area);

/** The console page for the record an entry is about, when it has one. */
export const targetHref = (target: ActivityEntry['target']): string | null => {
  if (!target?.id) return null;
  switch (target.type) {
    case 'store':
      return `${APP_ROUTES.vendors}/${target.id}`;
    case 'customer':
      return `${APP_ROUTES.customers}/${target.id}`;
    case 'listing':
      return `${APP_ROUTES.productDetails}?id=${target.id}`;
    case 'ticket':
      return `${APP_ROUTES.support}/${target.id}`;
    default:
      return null;
  }
};

const TARGET_NOUN: Record<string, string> = {
  store: 'store',
  listing: 'listing',
  customer: 'customer',
  staff: 'staff member',
  role: 'role',
  ticket: 'ticket',
  dispute: 'dispute',
  note: 'note',
  collection: 'collection',
  template: 'template',
  article: 'article',
  category: 'category',
  tag: 'tag',
  style: 'style',
  broadcast: 'broadcast',
  waitlist_link: 'referral link',
  assistant_action: 'action',
};

/** What to call the record when its name is unknown (it was never stored). */
export const targetFallback = (
  target: ActivityEntry['target']
): string | null =>
  target?.type ? `a ${TARGET_NOUN[target.type] ?? 'record'}` : null;

const DETAIL_LABELS: Record<string, string> = {
  reason: 'Reason',
  message: 'Message to the store',
  manual_note: 'Reviewer note',
  status: 'Status',
  decision: 'Decision',
  resolution: 'Resolution',
  refund_amount: 'Refund',
  admin_notes: 'Notes',
  activation_date: 'Goes live',
  body: 'Note',
  priority: 'Priority',
  audience: 'Audience',
  email: 'Email',
  kind: 'Kind',
  send_email: 'Also emailed',
  is_active: 'Active',
  productId: 'Listing',
};

const titleCase = (s: string) =>
  s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

const formatDetail = (key: string, value: unknown): string => {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (key === 'refund_amount' && typeof value === 'number')
    return `₦${value.toLocaleString('en-NG')}`;
  if (
    key === 'activation_date' &&
    typeof value === 'string' &&
    !isNaN(Date.parse(value))
  ) {
    return new Date(value).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  if (typeof value === 'string' && /^[a-z]+(_[a-z]+)*$/.test(value))
    return titleCase(value);
  return String(value);
};

/**
 * The small print under an entry, one line each: "Reason: Blurry photos",
 * "Changed: Minimum payout, Commission rate".
 */
export const detailLines = (
  entry: ActivityEntry
): { label: string; value: string }[] => {
  const details = entry.details ?? {};
  const lines: { label: string; value: string }[] = [];
  for (const [key, value] of Object.entries(details)) {
    if (key === 'fields') continue;
    if (value === null || value === undefined || value === '') continue;
    lines.push({
      label: DETAIL_LABELS[key] ?? titleCase(key),
      value: formatDetail(key, value),
    });
  }
  const fields = Array.isArray(details.fields)
    ? (details.fields as string[])
    : [];
  if (fields.length) {
    const isSettings = entry.area === 'settings';
    const names = fields.map((f) =>
      isSettings ? settingLabel(f) : titleCase(f)
    );
    lines.push({ label: 'Changed', value: names.join(', ') });
  }
  return lines;
};

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** The heading an entry is grouped under: Today, Yesterday, or the date. */
export const dayHeading = (iso: string, now: Date = new Date()): string => {
  const at = new Date(iso);
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return at.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
};

export const timeOf = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

/** Entries in order, split by day. */
export const groupByDay = (
  entries: ActivityEntry[],
  now: Date = new Date()
) => {
  const groups: { heading: string; entries: ActivityEntry[] }[] = [];
  for (const entry of entries) {
    const heading = dayHeading(entry.at, now);
    const last = groups[groups.length - 1];
    if (last?.heading === heading) last.entries.push(entry);
    else groups.push({ heading, entries: [entry] });
  }
  return groups;
};

/** "Since" for the period filter. */
export const PERIODS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
] as const;

export const sinceFor = (
  period: string,
  now: Date = new Date()
): string | undefined => {
  const days = Number(period);
  if (!days) return undefined;
  return new Date(startOfDay(now) - (days - 1) * 86_400_000).toISOString();
};
