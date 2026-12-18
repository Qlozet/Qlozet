'use client';

// Payments: with split payments Qlozet never holds shoppers' money, so a
// refund goes back to the card. When the card can't take it (closed card,
// refused refund, or more than the charge) it is held here to be paid by
// bank transfer by hand, then marked paid with a note. Card refunds come out
// of Qlozet's own Flutterwave / Paystack balance until the store repays them,
// so the balances sit on the same page.

import { useState, type ReactNode } from 'react';
import NiceModal from '@ebay/nice-modal-react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Landmark,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { MetricCard } from '@/pattern/common/molecules/metric-card';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfirmActionModal } from '@/pattern/common/organisms/confirm-action-modal';
import { useConsoleAccess } from '@/lib/hooks/use-console-access';
import { formatNaira } from '@/lib/vendors';
import { readApiError } from '@/redux/services/types';
import {
  useGetFloatCheckQuery,
  useGetHeldRefundsQuery,
  useMarkRefundPaidMutation,
  type HeldRefund,
  type HeldRefundStatus,
} from '@/redux/services/payments/payments.api-slice';

const TABS: { value: HeldRefundStatus; label: string }[] = [
  { value: 'pending', label: 'Waiting for a transfer' },
  { value: 'paid', label: 'Paid' },
];

const PROVIDER_LABEL = { flutterwave: 'Flutterwave', paystack: 'Paystack' };

const formatDate = (value?: string | null): string => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const shopperName = (row: HeldRefund): string => {
  const p = row.initiator;
  const name = [p?.first_name, p?.last_name].filter(Boolean).join(' ').trim();
  return name || p?.email || 'Shopper';
};

const Icon = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <div
    className={cn(
      'flex size-12 items-center justify-center rounded-[10px] text-white',
      bg
    )}
  >
    {children}
  </div>
);

const FloatPanel = () => {
  const { data, isLoading, isFetching, isError, refetch } =
    useGetFloatCheckQuery();
  const float = data?.data;
  const low = float?.low ?? [];
  const errors = float?.errors ? Object.keys(float.errors) : [];

  const balance = (value: number | null | undefined) =>
    value == null ? 'Could not read' : formatNaira(value);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-grey3 dark:text-gray-400">
          Card refunds are paid from these balances until the store pays the
          money back. Keep each above {formatNaira(float?.minimum ?? 100_000)}.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} />
          Check again
        </Button>
      </div>

      {(low.length > 0 || errors.length > 0) && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            {low.length > 0 &&
              `${low.map((p) => PROVIDER_LABEL[p]).join(' and ')} ${low.length > 1 ? 'are' : 'is'} low. Card refunds may fail and land here until it is topped up. `}
            {errors.length > 0 &&
              `${errors.map((p) => PROVIDER_LABEL[p as keyof typeof PROVIDER_LABEL] ?? p).join(' and ')} could not be read.`}
          </p>
        </div>
      )}

      {isError && (
        <p className="text-sm text-red-600 dark:text-red-400">
          The balances could not be loaded. Try again in a moment.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-[12px]" />
          ))
        ) : (
          <>
            <MetricCard
              title="Flutterwave balance"
              value={balance(float?.flutterwave)}
              subLabel={low.includes('flutterwave') ? 'Low' : undefined}
              icon={
                <Icon bg="bg-[#E8A87C]">
                  <Landmark className="size-6" />
                </Icon>
              }
            />
            <MetricCard
              title="Paystack balance"
              value={balance(float?.paystack)}
              subLabel={low.includes('paystack') ? 'Low' : undefined}
              icon={
                <Icon bg="bg-[#5DDAB4]">
                  <Wallet className="size-6" />
                </Icon>
              }
            />
            <MetricCard
              title="Refunds to transfer"
              value={formatNaira(float?.refunds_to_transfer)}
              subLabel={
                float ? `checked ${formatDate(float.checked_at)}` : undefined
              }
              icon={
                <Icon bg="bg-[#FF7976]">
                  <Banknote className="size-6" />
                </Icon>
              }
            />
          </>
        )}
      </div>
    </section>
  );
};

export const PaymentsTemplate = () => {
  const [tab, setTab] = useState<HeldRefundStatus>('pending');
  const { data: rows = [], isLoading, isError } = useGetHeldRefundsQuery(tab);
  const [markPaid] = useMarkRefundPaidMutation();
  const { can } = useConsoleAccess();
  const canMark = can('payments', 'edit');

  const onMarkPaid = (row: HeldRefund) => {
    NiceModal.show(ConfirmActionModal, {
      title: `Mark ${formatNaira(row.amount)} to ${shopperName(row)} as paid?`,
      description:
        'Only do this after the bank transfer has gone out. The shopper sees the refund as paid.',
      confirmLabel: 'Mark as paid',
      reason: {
        label: 'Account paid or transfer reference',
        placeholder: 'e.g. GTBank 0123456789, transfer ref 0045…',
        required: true,
      },
      onConfirm: async (note?: string) => {
        try {
          await markPaid({
            reference: row.reference,
            note: note ?? '',
          }).unwrap();
          toast.success('Refund marked as paid.');
        } catch (error) {
          toast.error(readApiError(error, 'The refund could not be updated.'));
          throw error;
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <FloatPanel />

      <section className="rounded-xl border bg-white p-4 custom-card-shadow dark:border-white/10 dark:bg-card lg:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[hsla(210,9%,31%,1)] dark:text-white">
              Refunds to pay by bank transfer
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              The shopper&apos;s card could not take these. Ask the shopper for
              their account, send the transfer, then mark it paid.
            </p>
          </div>
          <div className="flex gap-1 rounded-lg border p-0.5" role="group">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setTab(t.value)}
                aria-pressed={tab === t.value}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs',
                  tab === t.value
                    ? 'bg-muted font-medium'
                    : 'text-muted-foreground'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-2" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : isError ? (
          <p className="text-sm text-red-600 dark:text-red-400">
            The refunds could not be loaded. Refresh the page to try again.
          </p>
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {tab === 'pending'
              ? 'Nothing waiting. Every refund went back to the card.'
              : 'No refunds have been paid by transfer yet.'}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const paid = row.metadata?.paid_by_transfer;
              const contact = [
                row.initiator?.phone_number,
                row.initiator?.email,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <li
                  key={row.reference}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-[hsla(210,9%,31%,1)] dark:text-white">
                      {shopperName(row)}
                      {contact && (
                        <span className="font-normal text-muted-foreground">
                          {' '}
                          · {contact}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(row.createdAt)}
                      {row.metadata?.order_reference
                        ? ` · Order ${row.metadata.order_reference}`
                        : ''}
                      {row.metadata?.reason ? ` · ${row.metadata.reason}` : ''}
                    </p>
                    {tab === 'pending' && row.metadata?.card_refund_failed && (
                      <p className="text-xs text-muted-foreground">
                        Card refund: {row.metadata.card_refund_failed}
                      </p>
                    )}
                    {paid && (
                      <p className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5" />
                        Paid {formatDate(paid.at)}
                        {paid.by_name ? ` by ${paid.by_name}` : ''}
                        {paid.note ? ` · ${paid.note}` : ''}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <p className="text-sm font-semibold tabular-nums text-[hsla(210,9%,31%,1)] dark:text-white">
                      {formatNaira(row.amount)}
                    </p>
                    {tab === 'pending' && canMark && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => onMarkPaid(row)}
                      >
                        Mark paid
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
