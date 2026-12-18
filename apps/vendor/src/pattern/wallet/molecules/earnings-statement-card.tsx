'use client';

// Earnings statement (GET /wallets/statement): every sale, what Qlozet kept,
// how the store was paid, and anything taken back, newest first. With split
// payments most sales are paid to the store's bank at the moment of sale, so
// this list (not a wallet balance) is where a store sees its money.

import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import {
  useGetEarningsStatementQuery,
  type StatementLine,
} from '@/redux/services/wallet/wallet.api-slice';
import { formatNaira } from '../lib/transaction-fields';

const PERIODS = [
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
] as const;

const SHOWN = 8;

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

const formatDay = (value: string) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

// What a sale line says about where its money went.
const PAID_VIA: Record<string, string> = {
  bank: 'Paid to your bank',
  wallet: 'In your wallet',
  pending: 'On the way to your wallet',
};

const lineIcon = (line: StatementLine) => {
  switch (line.kind) {
    case 'sale':
      return line.paid_via === 'bank' ? Landmark : ArrowDownLeft;
    case 'refund_taken':
    case 'debt_recovered':
      return RotateCcw;
    case 'paid_to_bank':
      return ArrowUpRight;
    default:
      return Wallet;
  }
};

const lineDetail = (line: StatementLine): string => {
  if (line.kind === 'sale') {
    const parts = [
      line.gross != null ? `${formatNaira(line.gross)} sale` : null,
      line.commission ? `${formatNaira(line.commission)} commission` : null,
      line.paid_via ? PAID_VIA[line.paid_via] : null,
    ].filter(Boolean);
    return parts.join(' · ');
  }
  return line.order_reference ? `Order ${line.order_reference}` : '';
};

interface TotalProps {
  label: string;
  value?: number;
}

const Total: React.FC<TotalProps> = ({ label, value }) => (
  <div className="bg-muted/50 rounded-lg p-3">
    <p className="text-muted-foreground text-xs">{label}</p>
    <p className="mt-1 text-sm font-semibold tabular-nums">
      {typeof value === 'number' ? formatNaira(value) : '—'}
    </p>
  </div>
);

export const EarningsStatementCard: React.FC = () => {
  const [days, setDays] = useState<number>(30);
  const [showAll, setShowAll] = useState(false);
  const range = useMemo(() => {
    const to = new Date();
    const from = new Date(to.getTime() - days * 86_400_000);
    return { from: isoDay(from), to: isoDay(to) };
  }, [days]);

  const { data, isLoading, isError } = useGetEarningsStatementQuery(range);
  const statement = data?.data;
  const lines = statement?.lines ?? [];
  const shown = showAll ? lines : lines.slice(0, SHOWN);
  const split = statement?.settlement_mode === 'split';

  return (
    <div className="bg-card w-full rounded-xl border custom-card-shadow p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Earnings statement</h3>
          <p className="text-muted-foreground text-xs">
            {split
              ? 'Your share of each sale is paid to your bank when the customer pays.'
              : 'Each sale, what Qlozet kept, and how you were paid.'}
          </p>
        </div>
        <div className="flex gap-1 rounded-lg border p-0.5" role="group">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              type="button"
              onClick={() => {
                setDays(p.days);
                setShowAll(false);
              }}
              aria-pressed={days === p.days}
              className={
                days === p.days
                  ? 'bg-muted rounded-md px-2.5 py-1 text-xs font-medium'
                  : 'text-muted-foreground rounded-md px-2.5 py-1 text-xs'
              }
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Total label="Sales" value={statement?.totals.sales} />
        <Total label="Qlozet commission" value={statement?.totals.commission} />
        <Total label="You earned" value={statement?.totals.earned} />
        <Total
          label={split ? 'Paid to your bank' : 'Paid out'}
          value={
            statement
              ? split
                ? statement.totals.paid_at_sale + statement.totals.paid_to_bank
                : statement.totals.paid_to_bank
              : undefined
          }
        />
      </div>
      {statement && statement.totals.taken_back > 0 && (
        <p className="text-muted-foreground mt-2 text-xs">
          {formatNaira(statement.totals.taken_back)} was taken back for refunds
          or to pay what you owed in this period.
        </p>
      )}

      <div className="mt-4">
        {isLoading ? (
          <div className="space-y-2" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-muted h-10 animate-pulse rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-muted-foreground text-sm">
            Your statement could not be loaded. Refresh to try again.
          </p>
        ) : lines.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No sales or payments in this period.
          </p>
        ) : (
          <ul className="divide-y">
            {shown.map((line, i) => {
              const Icon = lineIcon(line);
              const detail = lineDetail(line);
              const negative = line.amount < 0;
              return (
                <li
                  key={`${line.kind}-${line.reference ?? ''}-${line.date}-${i}`}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {line.description}
                      </p>
                      <p className="text-muted-foreground truncate text-xs">
                        {formatDay(line.date)}
                        {detail ? ` · ${detail}` : ''}
                      </p>
                    </div>
                  </div>
                  <p
                    className={
                      negative
                        ? 'shrink-0 text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400'
                        : 'shrink-0 text-sm font-semibold tabular-nums'
                    }
                  >
                    {negative ? '-' : ''}
                    {formatNaira(Math.abs(line.amount))}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        {lines.length > SHOWN && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="text-muted-foreground mt-2 text-xs underline underline-offset-2"
          >
            {showAll ? 'Show fewer' : `Show all ${lines.length}`}
          </button>
        )}
      </div>
    </div>
  );
};
