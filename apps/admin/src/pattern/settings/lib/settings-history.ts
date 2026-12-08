// Settings history: names and readable values for what the backend records
// (GET /admin/settings/history). Labels and units come from the same
// catalogue the form is drawn from, so a change reads exactly as the field
// it was made in ("Commission rate: 10% → 12%").

import type { SettingsHistoryChange } from '@/redux/services/settings/settings.api-slice';
import {
  AI_TOKENS_TAB_SLUG,
  SETTINGS_TABS,
  TOKEN_PRICE_USD_KEY,
  fieldKeysForTab,
  type SettingsFieldSpec,
  type SettingsTab,
} from './settings-tabs';

const FIELD_SPECS = new Map<string, SettingsFieldSpec>(
  SETTINGS_TABS.flatMap((tab) =>
    tab.sections.flatMap((section) => section.fields)
  ).map((field) => [field.key, field])
);

// Settings that are saved outside the field catalogue.
const OTHER_LABELS: Record<string, string> = {
  [TOKEN_PRICE_USD_KEY]: 'Token price (USD)',
  'token_price.ngn.amount': 'Token price (naira)',
  token_packs: 'Token packs',
  supported_currencies: 'Supported currencies',
  currency_processor_map: 'Payment provider by currency',
};

/**
 * The keys whose history a tab shows. The AI tab also owns the token price
 * (both halves, so a naira refresh shows) and the token packs.
 */
export const historyKeysForTab = (tab: SettingsTab): string[] =>
  tab.slug === AI_TOKENS_TAB_SLUG
    ? [
        ...fieldKeysForTab(tab).filter((key) => key !== TOKEN_PRICE_USD_KEY),
        'token_price',
        'token_packs',
      ]
    : fieldKeysForTab(tab);

const humanize = (key: string) => {
  const words = key.split('.').pop()!.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export const settingLabel = (key: string): string =>
  FIELD_SPECS.get(key)?.label ?? OTHER_LABELS[key] ?? humanize(key);

/** The tab a setting lives on, for the "All settings" view. */
export const tabLabelForKey = (key: string): string | null => {
  const tab = SETTINGS_TABS.find((t) =>
    historyKeysForTab(t).some((k) => key === k || key.startsWith(`${k}.`))
  );
  return tab?.label ?? null;
};

const number = (n: number, fractionDigits = 2) =>
  n.toLocaleString('en-NG', { maximumFractionDigits: fractionDigits });

const plural = (n: number, word: string) =>
  `${number(n)} ${n === 1 ? word.replace(/s$/, '') : word}`;

type TokenPack = {
  name?: string;
  tokens?: number;
  bonus_tokens?: number;
  price_ngn?: number;
  active?: boolean;
};

/** One line per pack: "Starter · 100 tokens + 10 bonus · ₦1,000". */
export const tokenPackLines = (value: unknown): string[] =>
  Array.isArray(value)
    ? (value as TokenPack[]).map((pack) => {
        const tokens = plural(pack.tokens ?? 0, 'tokens');
        const bonus = pack.bonus_tokens
          ? ` + ${number(pack.bonus_tokens)} bonus`
          : '';
        const hidden = pack.active === false ? ' (hidden)' : '';
        return `${pack.name || 'Pack'} · ${tokens}${bonus} · ₦${number(pack.price_ngn ?? 0)}${hidden}`;
      })
    : [];

/** A recorded value as the admin would have typed or picked it. */
export const formatSettingValue = (key: string, value: unknown): string => {
  if (value === null || value === undefined || value === '') return 'Not set';

  if (key === 'token_packs') {
    const count = Array.isArray(value) ? value.length : 0;
    return count === 0 ? 'No packs' : plural(count, 'packs');
  }
  if (key === TOKEN_PRICE_USD_KEY && typeof value === 'number')
    return `$${number(value, 4)}`;
  if (key === 'token_price.ngn.amount' && typeof value === 'number')
    return `₦${number(value)}`;

  const spec = FIELD_SPECS.get(key);
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (spec?.options) {
    const option = spec.options.find((o) => o.value === String(value));
    if (option) return option.label;
  }
  if (typeof value === 'number') {
    switch (spec?.unit) {
      case 'naira':
        return `₦${number(value)}`;
      case 'usd':
        return `$${number(value, 4)}`;
      case 'percent':
        return `${number(value)}%`;
      case 'days':
        return plural(value, 'days');
      case 'hours':
        return plural(value, 'hours');
      case 'units':
        return plural(value, 'units');
      case 'yards':
        return plural(value, 'yards');
      case 'tokens':
        return plural(value, 'tokens');
      case 'pixels':
        return `${number(value)} px`;
      case 'megabytes':
        return `${number(value)} MB`;
      default:
        return number(value);
    }
  }
  if (Array.isArray(value))
    return value.length ? value.map(String).join(', ') : 'None';
  if (typeof value === 'object') {
    const pairs = Object.entries(value as Record<string, unknown>);
    return pairs.length
      ? pairs.map(([k, v]) => `${k}: ${String(v)}`).join(', ')
      : 'None';
  }
  return String(value);
};

/** "Today, 14:20", "Yesterday, 09:05", else "3 Dec 2026, 14:20". */
export const formatWhen = (iso: string, now: Date = new Date()): string => {
  const at = new Date(iso);
  const time = at.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const startOf = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(at)) / 86_400_000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  const date = at.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `${date}, ${time}`;
};

export const initials = (name: string): string =>
  name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('') || '?';

/** Changes ordered as the form shows them, so an entry reads top to bottom. */
export const orderChanges = (
  changes: SettingsHistoryChange[]
): SettingsHistoryChange[] => {
  const order = SETTINGS_TABS.flatMap((tab) => historyKeysForTab(tab));
  const rank = (key: string) => {
    const i = order.findIndex((k) => key === k || key.startsWith(`${k}.`));
    return i === -1 ? order.length : i;
  };
  return [...changes].sort((a, b) => rank(a.key) - rank(b.key));
};
