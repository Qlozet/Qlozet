import { describe, expect, it } from 'vitest';
import type { ActivityEntry } from '@/redux/services/activity/activity.api-slice';
import {
  areaLabel,
  dayHeading,
  detailLines,
  groupByDay,
  sinceFor,
  targetFallback,
  targetHref,
} from '../activity-format';

const entry = (over: Partial<ActivityEntry> = {}): ActivityEntry => ({
  id: '1',
  at: new Date(2026, 11, 8, 14, 20).toISOString(),
  by: { id: 'u1', name: 'Ada Obi', email: 'ada@qlozet.app', role: 'Admin' },
  action: 'PlatformController.approve',
  label: 'Approved store',
  area: 'vendors',
  target: { type: 'store', id: 's1', name: 'Afra Threads' },
  details: null,
  ...over,
});

describe('activity links and names', () => {
  it('links stores, customers, listings and tickets to their pages', () => {
    expect(targetHref({ type: 'store', id: 's1', name: null })).toBe(
      '/vendors/s1'
    );
    expect(targetHref({ type: 'listing', id: 'p1', name: null })).toBe(
      '/product-details?id=p1'
    );
    expect(targetHref({ type: 'ticket', id: 't1', name: null })).toBe(
      '/support/t1'
    );
    expect(targetHref({ type: 'role', id: 'r1', name: null })).toBeNull();
  });

  it('names an unknown record by its kind', () => {
    expect(
      targetFallback({ type: 'waitlist_link', id: null, name: null })
    ).toBe('a referral link');
  });

  it('labels areas from the permission grid', () => {
    expect(areaLabel('vendors')).toBe('Vendors');
    expect(areaLabel('other')).toBe('Other');
  });
});

describe('detailLines', () => {
  it('reads reasons and statuses plainly', () => {
    expect(
      detailLines(
        entry({ details: { reason: 'Blurry photos', status: 'suspended' } })
      )
    ).toEqual([
      { label: 'Reason', value: 'Blurry photos' },
      { label: 'Status', value: 'Suspended' },
    ]);
  });

  it('names edited settings with their form labels', () => {
    const lines = detailLines(
      entry({
        area: 'settings',
        details: { fields: ['minimum_payout', 'listing_review_mode'] },
      })
    );
    expect(lines).toEqual([
      { label: 'Changed', value: 'Minimum payout, New listings' },
    ]);
  });

  it('formats refunds in naira', () => {
    expect(detailLines(entry({ details: { refund_amount: 12500 } }))).toEqual([
      { label: 'Refund', value: '₦12,500' },
    ]);
  });
});

describe('days', () => {
  const now = new Date(2026, 11, 8, 18, 0);
  it('heads groups Today, Yesterday, then the date', () => {
    expect(dayHeading(new Date(2026, 11, 8, 9).toISOString(), now)).toBe(
      'Today'
    );
    expect(dayHeading(new Date(2026, 11, 7, 9).toISOString(), now)).toBe(
      'Yesterday'
    );
    expect(dayHeading(new Date(2026, 11, 3, 9).toISOString(), now)).toBe(
      'Thursday 3 December'
    );
  });

  it('groups consecutive entries by day', () => {
    const groups = groupByDay(
      [
        entry({ id: 'a', at: new Date(2026, 11, 8, 12).toISOString() }),
        entry({ id: 'b', at: new Date(2026, 11, 8, 9).toISOString() }),
        entry({ id: 'c', at: new Date(2026, 11, 7, 9).toISOString() }),
      ],
      now
    );
    expect(groups.map((g) => [g.heading, g.entries.length])).toEqual([
      ['Today', 2],
      ['Yesterday', 1],
    ]);
  });

  it('starts a period at the start of its first day', () => {
    expect(sinceFor('7', now)).toBe(new Date(2026, 11, 2).toISOString());
    expect(sinceFor('all', now)).toBeUndefined();
  });
});
