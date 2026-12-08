import { describe, expect, it } from 'vitest';
import { SETTINGS_TABS, AI_TOKENS_TAB_SLUG } from '../settings-tabs';
import {
  formatSettingValue,
  formatWhen,
  historyKeysForTab,
  initials,
  orderChanges,
  settingLabel,
  tabLabelForKey,
  tokenPackLines,
} from '../settings-history';

describe('settings history labels', () => {
  it('uses the form field label', () => {
    expect(settingLabel('minimum_payout')).toBe('Minimum payout');
    expect(settingLabel('listing_review_mode')).toBe('New listings');
  });

  it('names the token price halves and packs', () => {
    expect(settingLabel('token_price.ngn.amount')).toBe('Token price (naira)');
    expect(settingLabel('token_packs')).toBe('Token packs');
  });

  it('finds the tab a setting lives on, nested paths included', () => {
    expect(tabLabelForKey('minimum_payout')).toBe('Payouts');
    const ai = SETTINGS_TABS.find((t) => t.slug === AI_TOKENS_TAB_SLUG)!;
    expect(tabLabelForKey('token_price.ngn.amount')).toBe(ai.label);
  });

  it('the AI tab history covers both token price halves and the packs', () => {
    const ai = SETTINGS_TABS.find((t) => t.slug === AI_TOKENS_TAB_SLUG)!;
    expect(historyKeysForTab(ai)).toEqual(
      expect.arrayContaining(['token_price', 'token_packs'])
    );
  });
});

describe('formatSettingValue', () => {
  it('formats with the field unit', () => {
    expect(formatSettingValue('minimum_payout', 2000)).toBe('₦2,000');
    expect(formatSettingValue('token_price.ngn.amount', 80.5)).toBe('₦80.5');
  });

  it('shows the option label, not the stored value', () => {
    expect(formatSettingValue('listing_review_mode', 'live_first')).toBe(
      'Live first'
    );
  });

  it('reads empty values as Not set, and switches as On/Off', () => {
    expect(formatSettingValue('minimum_payout', null)).toBe('Not set');
    expect(formatSettingValue('anything', true)).toBe('On');
  });

  it('summarises token packs and lists them', () => {
    const packs = [
      {
        name: 'Starter',
        tokens: 100,
        bonus_tokens: 10,
        price_ngn: 1000,
        active: true,
      },
      { name: 'Pro', tokens: 1, bonus_tokens: 0, price_ngn: 50, active: false },
    ];
    expect(formatSettingValue('token_packs', packs)).toBe('2 packs');
    expect(tokenPackLines(packs)).toEqual([
      'Starter · 100 tokens + 10 bonus · ₦1,000',
      'Pro · 1 token · ₦50 (hidden)',
    ]);
  });
});

describe('formatWhen', () => {
  const now = new Date(2026, 11, 8, 18, 0);
  it('says Today and Yesterday', () => {
    expect(formatWhen(new Date(2026, 11, 8, 14, 20).toISOString(), now)).toBe(
      'Today, 14:20'
    );
    expect(formatWhen(new Date(2026, 11, 7, 9, 5).toISOString(), now)).toBe(
      'Yesterday, 09:05'
    );
  });
  it('gives the date for older changes', () => {
    expect(formatWhen(new Date(2026, 11, 3, 14, 20).toISOString(), now)).toBe(
      '3 Dec 2026, 14:20'
    );
  });
});

describe('initials and ordering', () => {
  it('takes two initials', () => {
    expect(initials('Ada Obi')).toBe('AO');
    expect(initials('ops@qlozet.app')).toBe('OQ');
  });
  it('orders changes as the form shows them', () => {
    const keys = orderChanges([
      { key: 'listing_review_mode', from: 1, to: 2 },
      { key: 'minimum_payout', from: 1, to: 2 },
    ]).map((c) => c.key);
    expect(keys).toEqual(['minimum_payout', 'listing_review_mode']);
  });
});
