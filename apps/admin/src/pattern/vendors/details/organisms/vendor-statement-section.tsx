'use client';

// A store's earnings statement (GET /admin/businesses/:id/statement), the
// same one the vendor sees on their wallet page: every sale, Qlozet's
// commission, how the store was paid, and anything taken back. With split
// payments most sales go to the store's bank at the moment of sale, so this
// list (not the wallet balance) is where its money shows. The debt panel
// shows what the store owes, what is being recovered from a sale right now,
// and the limit above which it can't take new orders.

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  RotateCcw,
  Wallet,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatNaira } from '@/lib/vendors';
import {
  useGetVendorStatementQuery,
  type StatementLine,
} from '@/redux/services/vendor-details/vendor-details.api-slice';

const PERIODS = [
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
] as const;

const SHOWN = 10;

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

const formatDay = (value: string) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

const PAID_VIA: Record<string, string> = {
  bank: 'Paid to their bank at the sale',
  wallet: 'Into their wallet',
  pending: 'Held, not yet in their wallet',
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

export const lineDetail = (line: StatementLine): string => {
  if (line.kind === 'sale') {
    return [
      line.gross != null ? `${formatNaira(line.gross)} sale` : null,
      line.commission ? `${formatNaira(line.commission)} commission` : null,
      line.paid_via ? PAID_VIA[line.paid_via] : null,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  return line.order_reference ? `Order ${line.order_reference}` : '';
};

const Total = ({ label, value }: { label: string; value?: number }) => (
  <div className="rounded-lg bg-muted/50 p-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="mt-1 text-sm font-semibold tabular-nums text-[hsla(210,9%,31%,1)] dark:text-white">
      {typeof value === 'number' ? formatNaira(value) : '—'}
    </p>
  </div>
);

export const VendorStatementSection = ({
  businessId,
}: {
  businessId: string;
}) => {
  const [days, setDays] = useState<number>(30);
  const [showAll, setShowAll] = useState(false);
  const range = useMemo(() => {
    const to = new Date();
    const from = new Date(to.getTime() - days * 86_400_000);
    return { from: isoDay(from), to: isoDay(to) };
  }, [days]);

  const { data, isLoading, isError } = useGetVendorStatementQuery(
    { businessId, ...range },
    { skip: !businessId }
  );
  const statement = data?.data;
  const lines = statement?.lines ?? [];
  const shown = showAll ? lines : lines.slice(0, SHOWN);
  const split = statement?.settlement_mode === 'split';
  const owed = statement?.owed;
  // amount already includes what is being recovered from a sale now.
  const totalOwed = owed?.amount ?? 0;
  // Same rule as the backend sell gate: only in split mode.
  const overLimit = Boolean(
    split && owed && owed.limit > 0 && totalOwed > owed.limit
  );

  return (
    <section
      aria-labelledby="vendor-statement-heading"
      className="rounded-2xl bg-white p-5 custom-card-shadow dark:bg-card"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h2
              id="vendor-statement-heading"
              className="text-lg font-bold text-[hsla(210,9%,31%,1)] dark:text-white"
            >
              Earnings statement
            </h2>
            {statement && (
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                {split ? 'Split payments' : 'Wallet payouts'}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            What the vendor sees on their wallet page.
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
              className={cn(
                'rounded-md px-2.5 py-1 text-xs',
                days === p.days
                  ? 'bg-muted font-medium'
                  : 'text-muted-foreground'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {overLimit && owed && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            Owes {formatNaira(totalOwed)}, over the {formatNaira(owed.limit)}{' '}
            limit. The store can&apos;t take new orders until it pays some of it
            back.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Total label="Sales" value={statement?.totals.sales} />
        <Total label="Qlozet commission" value={statement?.totals.commission} />
        <Total label="Store earned" value={statement?.totals.earned} />
        <Total
          label={split ? 'Paid to their bank' : 'Paid out'}
          value={
            statement
              ? split
                ? statement.totals.paid_at_sale + statement.totals.paid_to_bank
                : statement.totals.paid_to_bank
              : undefined
          }
        />
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Total label="Taken back" value={statement?.totals.taken_back} />
        <Total label="Owes Qlozet" value={owed?.amount} />
        <Total label="Of which being recovered" value={owed?.being_recovered} />
        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-xs text-muted-foreground">Debt limit</p>
          <p className="mt-1 text-sm font-semibold tabular-nums text-[hsla(210,9%,31%,1)] dark:text-white">
            {owed ? (owed.limit > 0 ? formatNaira(owed.limit) : 'None') : '—'}
          </p>
        </div>
      </div>

      <div className="mt-4">
        {isLoading ? (
          <div className="space-y-2" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-sm text-red-600 dark:text-red-400">
            The statement could not be loaded. Refresh the page to try again.
          </p>
        ) : lines.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No sales or payments in this period.
          </p>
        ) : (
          <ul className="divide-y divide-border">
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
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[hsla(210,9%,31%,1)] dark:text-white">
                        {line.description}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {formatDay(line.date)}
                        {detail ? ` · ${detail}` : ''}
                      </p>
                    </div>
                  </div>
                  <p
                    className={cn(
                      'shrink-0 text-sm font-semibold tabular-nums',
                      negative
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-[hsla(210,9%,31%,1)] dark:text-white'
                    )}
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
            className="mt-2 text-xs text-muted-foreground underline underline-offset-2"
          >
            {showAll ? 'Show fewer' : `Show all ${lines.length}`}
          </button>
        )}
      </div>
    </section>
  );
};
