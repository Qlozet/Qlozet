'use client';

// Split Payments Card - Organism
// The one switch for how stores get paid (platform setting settlement_mode).
// Off ('wallet'): Qlozet collects every payment and pays stores 14 days later.
// On ('split'): each card payment sends the store's share to its own
// subaccount. A store without a working Flutterwave subaccount can't be bought
// from in split mode, so the card shows how many stores are ready before the
// switch can be flipped, and the switch always asks first.
// Saved on its own, apart from the tab's Save button.

import { useState } from 'react';
import Link from 'next/link';
import NiceModal from '@ebay/nice-modal-react';
import { Loader2, RefreshCw, Split } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { APP_ROUTES } from '@/lib/routes';
import { useConsoleAccess } from '@/lib/hooks/use-console-access';
import { ConfirmActionModal } from '@/pattern/common/organisms/confirm-action-modal';
import { readApiError } from '@/redux/services/types';
import { useUpdatePlatformSettingsMutation } from '@/redux/services/settings/settings.api-slice';
import {
  useGetSplitReadinessQuery,
  useSyncSubaccountsMutation,
  type SplitNotReadyReason,
  type SplitReadiness,
} from '@/redux/services/payments/payments.api-slice';

export const REASON_TEXT: Record<SplitNotReadyReason, string> = {
  no_bank: 'No payout bank account yet',
  setup_failed: 'Subaccount setup failed',
  waiting: 'Subaccount not set up yet',
};

const SHOWN = 5;

/** What the confirm dialog says before split payments go on. */
export function switchOnWarning(r: SplitReadiness): string {
  const stop =
    r.not_ready === 0
      ? `All ${r.total} stores have a working subaccount, so every store keeps selling.`
      : `${r.not_ready} of ${r.total} stores have no working subaccount and can't be bought from until they do. ${r.ready} keep selling.`;
  return `${stop} From now on each card payment sends the store's share straight to its bank. Refunds go back to the shopper's card, shoppers can't add money to their wallet, and tokens are bought by card.`;
}

export const SplitPaymentsCard = () => {
  const { can } = useConsoleAccess();
  const canSwitch = can('settings', 'edit');
  const canSetUp = can('payments', 'edit');

  const { data, isLoading, isError, isFetching, refetch } =
    useGetSplitReadinessQuery();
  const [saveSettings] = useUpdatePlatformSettingsMutation();
  const [sync, { isLoading: isSyncing }] = useSyncSubaccountsMutation();
  const [showAll, setShowAll] = useState(false);

  const r = data?.data;
  const on = r?.settlement_mode === 'split';

  const setMode = async (mode: 'wallet' | 'split') => {
    try {
      await saveSettings({ settlement_mode: mode }).unwrap();
      toast.success(
        mode === 'split'
          ? 'Split payments are on. New card payments go straight to the stores.'
          : 'Split payments are off. New payments are collected by Qlozet again.'
      );
      refetch();
    } catch (e) {
      toast.error(readApiError(e, 'Could not change how stores are paid.'));
      throw e;
    }
  };

  const askSwitch = () => {
    if (!r) return;
    if (on) {
      NiceModal.show(ConfirmActionModal, {
        title: 'Turn off split payments?',
        description:
          'New payments go back to Qlozet collecting and paying stores 14 days later, refunds go to the shopper’s wallet again, and shoppers can add money to their wallet. Payments already split stay with the stores, and refunds on those still go back to the card.',
        confirmLabel: 'Turn off split payments',
        onConfirm: () => setMode('wallet'),
      });
      return;
    }
    NiceModal.show(ConfirmActionModal, {
      title: 'Turn on split payments?',
      description: switchOnWarning(r),
      confirmLabel: 'Turn on split payments',
      destructive: r.not_ready > 0,
      onConfirm: () => setMode('split'),
    });
  };

  const onSetUp = async () => {
    try {
      const res = await sync().unwrap();
      const s = res?.data;
      if (!s) return;
      toast.success(
        s.checked === 0
          ? 'Every store with a bank account is already set up.'
          : `Checked ${s.checked} stores: ${s.ready} ready, ${s.failed.length} failed.${s.remaining > 0 ? ` ${s.remaining} still to go.` : ''}`
      );
    } catch (e) {
      toast.error(readApiError(e, 'Could not set the stores up.'));
    }
  };

  const shown = r ? (showAll ? r.stores : r.stores.slice(0, SHOWN)) : [];

  return (
    <section className="rounded-xl bg-white p-5 custom-card-shadow border dark:border-white/10 dark:bg-card lg:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-white/10 dark:text-white">
            <Split className="size-4" />
          </div>
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-grey-black dark:text-white">
              Split payments
              {r && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-medium',
                    on
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-300'
                  )}
                >
                  {on ? 'On' : 'Off'}
                </span>
              )}
            </h3>
            <p className="mt-0.5 text-xs text-grey3 dark:text-gray-400">
              Off, Qlozet collects every payment and pays stores 14 days later.
              On, each card payment sends the store&apos;s share straight to its
              bank through its Flutterwave subaccount (Paystack as backup).
              Refunds go back to the card, shoppers can&apos;t add money to
              their wallet, and tokens are bought by card. A store without a
              working subaccount can&apos;t be bought from while this is on.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          aria-label="Check the stores again"
        >
          <RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} />
          Check again
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : isError || !r ? (
        <p className="text-sm text-red-600 dark:text-red-400">
          Could not count the stores. Check again in a moment.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Tile
              label="Can still sell"
              value={`${r.ready} of ${r.total}`}
              hint="Working Flutterwave subaccount"
            />
            <Tile
              label="With Paystack backup"
              value={String(r.backup_ready)}
              hint="Can still sell if Flutterwave is down"
            />
            <Tile
              label="Would stop selling"
              value={String(r.not_ready)}
              hint={`${r.no_bank} no bank · ${r.setup_failed} failed · ${r.waiting} not set up`}
              warn={r.not_ready > 0}
            />
          </div>

          {r.stores.length > 0 && (
            <div className="rounded-lg border border-border/60 dark:border-white/10">
              <ul className="divide-y divide-border/60 dark:divide-white/10">
                {shown.map((s) => (
                  <li
                    key={s.business_id}
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-3 py-2 text-sm"
                  >
                    <Link
                      href={`${APP_ROUTES.vendors}/${s.business_id}`}
                      className="font-medium text-grey-black hover:underline dark:text-white"
                    >
                      {s.business_name}
                    </Link>
                    <span className="text-xs text-grey3 dark:text-gray-400">
                      {REASON_TEXT[s.reason]}
                      {s.error ? `: ${s.error}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
              {r.stores.length > SHOWN && (
                <button
                  type="button"
                  className="w-full border-t border-border/60 px-3 py-2 text-xs font-medium text-primary hover:underline dark:border-white/10"
                  onClick={() => setShowAll((v) => !v)}
                >
                  {showAll
                    ? 'Show fewer'
                    : `Show all ${r.stores.length}${r.not_ready > r.stores.length ? ` of ${r.not_ready}` : ''}`}
                </button>
              )}
            </div>
          )}

          {!on && (
            <p className="text-xs text-grey3 dark:text-gray-400">
              Before turning it on: the new vendor agreement is live, the
              website&apos;s Terms say stores are paid at the sale, and the new
              phone app is out.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {canSetUp && r.no_bank < r.not_ready && (
              <Button variant="outline" onClick={onSetUp} disabled={isSyncing}>
                {isSyncing && <Loader2 className="size-4 animate-spin" />}
                Set up stores now
              </Button>
            )}
            {canSwitch && (
              <Button
                variant={on ? 'outline' : 'default'}
                onClick={askSwitch}
                disabled={!on && r.ready === 0}
              >
                {on ? 'Turn off split payments' : 'Turn on split payments'}
              </Button>
            )}
          </div>
          {canSwitch && !on && r.ready === 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              No store has a working subaccount yet, so nobody could be bought
              from. Set the stores up first.
            </p>
          )}
          {!canSwitch && (
            <p className="text-xs text-grey3 dark:text-gray-400">
              Only staff who can edit settings can switch this.
            </p>
          )}
        </div>
      )}
    </section>
  );
};

const Tile = ({
  label,
  value,
  hint,
  warn = false,
}: {
  label: string;
  value: string;
  hint: string;
  warn?: boolean;
}) => (
  <div
    className={cn(
      'rounded-lg border border-border/60 p-3 dark:border-white/10',
      warn &&
        'border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10'
    )}
  >
    <p className="text-xs text-grey3 dark:text-gray-400">{label}</p>
    <p className="mt-0.5 text-lg font-semibold text-grey-black dark:text-white">
      {value}
    </p>
    <p className="mt-0.5 text-[11px] text-grey3 dark:text-gray-400">{hint}</p>
  </div>
);
