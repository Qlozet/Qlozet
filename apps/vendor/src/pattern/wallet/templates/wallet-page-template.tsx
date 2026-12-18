'use client';

// Wallet Page Template
// Vendor wallet: headline cards (balance + total received) with Send money /
// Fund wallet actions, and a "Recent Transactions" table. Balance comes from
// GET /wallets/balance and transactions from GET /transactions/vendor.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import NiceModal from '@ebay/nice-modal-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { PaginationState } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Landmark, ChevronRight, RotateCcw } from 'lucide-react';
import {
  useGetWalletBalanceQuery,
  useGetWalletTransactionsQuery,
  useLazyVerifyWalletPaymentQuery,
  useGetPayoutAccountQuery,
  useGetEarningsStatementQuery,
} from '@/redux/services/wallet/wallet.api-slice';
import { Button } from '@/components/ui/button';
import {
  TOKEN_CHECKOUT_KEY,
  useGetTokenBalanceQuery,
  useLazyConfirmTokenCheckoutQuery,
} from '@/redux/services/tokens/tokens.api-slice';
import { DataTable } from '@/pattern/common/organisms/table/data-table';
import { TableToolbar } from '@/pattern/common/molecules/table-toolbar';
import { WalletStatsSection } from '../molecules/wallet-stats-section';
import { NextPayoutsCard } from '../molecules/next-payouts-card';
import { EarningsStatementCard } from '../molecules/earnings-statement-card';
import { FundWithPaystackModal } from '../organisms/fund-with-paystack-modal';
import { FundWalletModal } from '../organisms/fund-wallet-modal';
import { WithdrawModal } from '../organisms/withdraw-modal';
import { useVendorAccess } from '@/lib/hooks/use-vendor-access';
import { PurchaseTokensModal } from '../organisms/purchase-tokens-modal';
import { TransactionDetailsModal } from '../organisms/transaction-details-modal';
import { createTransactionColumns } from '../molecules/wallet-transactions-columns';
import {
  TransactionFilterMenu,
  type TransactionStatusFilter,
} from '../molecules/transaction-filter-menu';
import {
  formatDate,
  formatNaira,
  readAmount,
  readNarration,
  readStatus,
  readTransactionDate,
  readTransactionId,
  readTransactionType,
  transactionBadge,
  type TransactionRow,
} from '../lib/transaction-fields';
import { readApiError } from '@/redux/services/types';

const PAGE_SIZE = 6;

// The balance response shape is undocumented — read the most likely keys.
const readBalance = (raw: unknown): number | undefined => {
  if (typeof raw === 'number') return raw;
  const d = (raw ?? {}) as Record<string, unknown>;
  for (const key of [
    'balance',
    'availableBalance',
    'available_balance',
    'amount',
  ]) {
    if (typeof d[key] === 'number') return d[key] as number;
  }
  return undefined;
};

// Held (pending) earnings — the money earned but not yet released to the
// spendable balance. The source of truth is the WALLET's `pending_balance`
// (GET /wallets/balance): recordBusinessEarnings increments it and the
// release cron decrements it. (The business profile's `pending_payout_balance`
// is a dead field — never incremented — so we do NOT read it here.)
const readPendingBalance = (raw: unknown): number | undefined => {
  const d = (raw ?? {}) as Record<string, unknown>;
  for (const key of ['pending_balance', 'pendingBalance', 'held_balance']) {
    if (typeof d[key] === 'number') return d[key] as number;
  }
  return undefined;
};

// Money owed back to the platform (GET /wallets/balance, owed_balance): a
// refund the spendable balance could not cover because it had already been
// withdrawn. It is taken from the next earnings release, and withdrawals stay
// closed until it is cleared - so say so up front, not only at withdraw time.
const readOwedBalance = (raw: unknown): number => {
  const d = (raw ?? {}) as Record<string, unknown>;
  return typeof d.owed_balance === 'number' ? d.owed_balance : 0;
};

// The transactions envelope is undocumented — pull the row array from the most
// likely nesting.
const readTransactionList = (raw: unknown): TransactionRow[] => {
  if (Array.isArray(raw)) return raw as TransactionRow[];
  const d = (raw ?? {}) as Record<string, unknown>;
  const candidates = [d.data, d.transactions, d.results, d.items];
  for (const c of candidates) {
    if (Array.isArray(c)) return c as TransactionRow[];
  }
  // One extra level of nesting (e.g. { data: { data: [...] } }).
  const nested = (d.data ?? {}) as Record<string, unknown>;
  if (Array.isArray(nested.data)) return nested.data as TransactionRow[];
  return [];
};

const exportTransactionsToCsv = (rows: TransactionRow[]) => {
  const headers = [
    'Date',
    'Transaction ID',
    'Transaction type',
    'Narration',
    'Amount',
    'Status',
  ];
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const lines = rows.map((t) =>
    [
      formatDate(readTransactionDate(t)),
      readTransactionId(t),
      readTransactionType(t),
      readNarration(t),
      formatNaira(readAmount(t)),
      readStatus(t),
    ]
      .map((cell) => escape(String(cell)))
      .join(',')
  );
  const csv = [headers.map(escape).join(','), ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'wallet-transactions.csv';
  link.click();
  URL.revokeObjectURL(url);
};

export const WalletPageTemplate: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<TransactionStatusFilter>('all');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const {
    data: balanceData,
    isLoading: isBalanceLoading,
    refetch: refetchBalance,
  } = useGetWalletBalanceQuery();

  const {
    data: tokenData,
    isLoading: isTokenLoading,
    refetch: refetchTokens,
  } = useGetTokenBalanceQuery();

  // Whether a payout bank account is linked — drives the setup banner below.
  const { data: payoutRes, isLoading: isPayoutLoading } =
    useGetPayoutAccountQuery();
  const payoutLinked = payoutRes?.data?.linked;
  const { can: canUse } = useVendorAccess();

  const {
    data: transactionsData,
    isLoading,
    isFetching,
    isSuccess,
    isError,
    error,
    refetch: refetchTransactions,
  } = useGetWalletTransactionsQuery({ status: 'all' });

  const [verifyPayment] = useLazyVerifyWalletPaymentQuery();
  const [confirmTokenCheckout] = useLazyConfirmTokenCheckoutQuery();

  // On return from Paystack checkout the URL carries `?reference=…&trxref=…`.
  // Verify it once, credit the wallet, refresh the data, then strip the params.
  const verifiedRef = useRef(false);
  useEffect(() => {
    const reference =
      searchParams.get('reference') ?? searchParams.get('trxref');
    if (!reference || verifiedRef.current) return;
    verifiedRef.current = true;

    // A token pack bought by card (split payments) returns here too; the
    // modal remembered its reference before leaving.
    let tokenRef: string | null = null;
    try {
      tokenRef = sessionStorage.getItem(TOKEN_CHECKOUT_KEY);
      sessionStorage.removeItem(TOKEN_CHECKOUT_KEY);
    } catch {
      tokenRef = null;
    }

    // true when the reference was a token purchase (toast already shown).
    const confirmTokens = async (): Promise<boolean> => {
      const res = await confirmTokenCheckout(reference).unwrap();
      const result = res?.data;
      if (result?.status === 'success' || (result?.tokens_added ?? 0) > 0) {
        toast.success(
          `${(result?.tokens_added ?? 0).toLocaleString()} tokens added.`
        );
      } else {
        toast.message(
          'Your card payment is not confirmed yet. The tokens are added as soon as it goes through.'
        );
      }
      refetchTokens();
      return true;
    };

    (async () => {
      try {
        if (tokenRef === reference) {
          await confirmTokens();
          return;
        }
        const res = await verifyPayment(reference).unwrap();
        toast.success(res?.message || 'Wallet funded successfully.');
        refetchBalance();
        refetchTransactions();
      } catch (err) {
        // The reference may be a token purchase whose note was lost (another
        // tab, storage blocked): try that before reporting a failure.
        const wasTokens =
          tokenRef !== reference && (await confirmTokens().catch(() => false));
        if (!wasTokens) {
          const message = readApiError(
            err,
            'We could not verify your payment. Please contact support if you were charged.'
          );
          toast.error(message);
        }
      } finally {
        // Strip query params synchronously from the browser address bar
        // so a manual refresh doesn't trigger verification again.
        window.history.replaceState(null, '', pathname);
      }
    })();
  }, [
    searchParams,
    verifyPayment,
    confirmTokenCheckout,
    refetchTokens,
    refetchBalance,
    refetchTransactions,
    router,
    pathname,
  ]);

  // Real wallet balance (GET /wallets/balance). Undefined until it resolves, so
  // the card shows an honest "—" rather than a fabricated figure.
  const balance = readBalance(balanceData?.data);
  // Held earnings come from the wallet itself (pending_balance), not the
  // business profile — see readPendingBalance.
  const pendingBalance = readPendingBalance(balanceData?.data);
  const owedBalance = readOwedBalance(balanceData?.data);

  // Split payments: sales are paid to the store's bank at the sale, so the
  // wallet only holds the odd part a split couldn't carry. What the store
  // owes is taken from its next sales, or paid here.
  const { data: statementRes } = useGetEarningsStatementQuery();
  const split = statementRes?.data?.settlement_mode === 'split';
  const owed = split
    ? (statementRes?.data?.owed.amount ?? owedBalance)
    : owedBalance;
  const owedLimit = statementRes?.data?.owed.limit ?? 0;

  const transactions = useMemo(
    () => readTransactionList(transactionsData?.data),
    [transactionsData]
  );

  // The endpoint has no search param, so filter client-side across the fields
  // the design lets you scan, plus the status chosen in the Filter menu.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((t) => {
      // "Pending" covers everything still in flight: processing card
      // payments and withdrawals on their way.
      const label = transactionBadge(readStatus(t)).label.toLowerCase();
      const matchesStatus =
        statusFilter === 'all' ||
        label === statusFilter ||
        (statusFilter === 'pending' &&
          (label === 'processing' || label === 'on its way'));
      if (!matchesStatus) return false;
      if (!q) return true;
      return [readTransactionId(t), readTransactionType(t), readNarration(t)]
        .filter(Boolean)
        .some((field) => field.toLowerCase().includes(q));
    });
  }, [transactions, search, statusFilter]);

  // Reset to the first page whenever the search or status filter narrows the set.
  useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [search, statusFilter]);

  const openDetails = (transaction: TransactionRow) =>
    NiceModal.show(TransactionDetailsModal, { transaction });

  const handleExport = () => {
    if (filtered.length === 0) {
      toast.info('No transactions to export yet.');
      return;
    }
    exportTransactionsToCsv(filtered);
  };

  const columns = useMemo(() => createTransactionColumns(openDetails), []);

  return (
    <div className="w-full min-h-screen h-fit space-y-6 pb-10">
      {/* Prompt to link a payout account — withdrawals are blocked until one
          exists, so surface it up front rather than only at withdraw time. */}
      {!isPayoutLoading && !payoutLinked && canUse('payout_account.manage') && (
        <div className="flex flex-col gap-3 rounded-[10px] border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/40 dark:bg-amber-900/20 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400">
              <Landmark className="size-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
                Set up your payout account
              </p>
              <p className="text-xs text-amber-800/80 dark:text-amber-300/70">
                Link the bank account your withdrawals are paid to. You can’t
                withdraw earnings until this is done.
              </p>
            </div>
          </div>
          <Button
            onClick={() => router.push('/settings?tab=payout')}
            className="shrink-0 bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-600"
          >
            Set up payout
            <ChevronRight className="ml-1 size-4" />
          </Button>
        </div>
      )}

      {owed > 0 && (
        <div className="flex flex-col gap-3 rounded-[10px] border border-rose-200 bg-rose-50 p-4 dark:border-rose-900/40 dark:bg-rose-900/20 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400">
              <RotateCcw className="size-5" />
            </div>
            <div>
              <p className="text-sm font-medium text-rose-900 dark:text-rose-200">
                {split
                  ? `You owe ${formatNaira(owed)}`
                  : `${formatNaira(owed)} owed from refunded orders`}
              </p>
              <p className="text-xs text-rose-800/80 dark:text-rose-300/70">
                {split
                  ? `From refunds or penalties on your orders. It comes out of your next sales before they reach your bank, or you can pay it now.${
                      owedLimit > 0
                        ? ` Above ${formatNaira(owedLimit)}, customers can't buy from your store until it is paid.`
                        : ''
                    }`
                  : 'A refund was issued on an order after its earnings had already been withdrawn. The amount is taken from your next earnings release, and withdrawals reopen once it is cleared.'}
              </p>
            </div>
          </div>
          {split && canUse('wallet.fund') && (
            <Button
              onClick={() =>
                NiceModal.show(FundWithPaystackModal, {
                  amount: owed,
                  purpose: 'debt',
                })
              }
              className="shrink-0 bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600"
            >
              Pay now
            </Button>
          )}
        </div>
      )}

      <WalletStatsSection
        balance={balance}
        pendingBalance={pendingBalance}
        tokenBalance={tokenData?.data?.tokens ?? tokenData?.data?.balance}
        isLoading={isBalanceLoading}
        isTokenLoading={isTokenLoading}
        onPurchaseTokens={() => NiceModal.show(PurchaseTokensModal)}
        onWithdraw={
          // Split stores are paid at the sale; withdraw only what the wallet
          // still holds.
          canUse('wallet.withdraw') && (!split || (balance ?? 0) > 0)
            ? () => NiceModal.show(WithdrawModal, { balance })
            : undefined
        }
        onFundWallet={
          // Split stores add money only to pay what they owe (Pay now above).
          canUse('wallet.fund') && !split
            ? () => NiceModal.show(FundWalletModal)
            : undefined
        }
      />

      {/* What makes up Pending Earnings, and when each part lands. */}
      {(!split || (pendingBalance ?? 0) > 0) && <NextPayoutsCard />}

      <EarningsStatementCard />

      {/* Recent transactions */}
      <div
        id="recent-transactions"
        className="bg-card w-full rounded-xl border custom-card-shadow"
      >
        <TableToolbar
          title="Recent Transactions"
          search={search}
          onSearchChange={setSearch}
          filterControl={
            <TransactionFilterMenu
              value={statusFilter}
              onChange={setStatusFilter}
            />
          }
          onExport={handleExport}
        />
        <DataTable
          columns={columns}
          data={filtered}
          isLoading={isLoading}
          isFetching={isFetching}
          isSuccess={isSuccess}
          isError={isError}
          error={error}
          pagination={pagination}
          setPagination={setPagination}
          onRowClick={openDetails}
          emptyMessage="No transactions yet."
          minWidth="980px"
        />
      </div>
    </div>
  );
};

export default WalletPageTemplate;
