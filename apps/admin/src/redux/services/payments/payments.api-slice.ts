// Payments API Slice
// Split payments: a refund the shopper's card could not take is held for a
// bank transfer by hand (backend wallets/manual-refunds.controller.ts), and
// card refunds are paid from Qlozet's own Flutterwave / Paystack balance
// until the store repays it, so staff watch that balance here too.

import { baseAPI } from '@/redux/api/base-api';
import { ApiResponse } from '../types';

export type HeldRefundStatus = 'pending' | 'paid';

export interface HeldRefund {
  _id: string;
  reference: string;
  amount: number;
  /** 'pending' while waiting for the transfer, 'success' once marked paid. */
  status: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  /** The shopper the refund is for (populated by the backend). */
  initiator?: {
    _id?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone_number?: string;
  } | null;
  metadata?: {
    order_reference?: string;
    reason?: string;
    original_transaction?: string;
    /** Why the card could not take it. */
    card_refund_failed?: string;
    paid_by_transfer?: {
      at?: string;
      by_id?: string | null;
      by_name?: string | null;
      note?: string | null;
    };
  };
}

/** GET /admin/payments/refunds/float */
export interface FloatCheck {
  checked_at: string;
  /** Naira balance, null when the provider could not be read. */
  flutterwave: number | null;
  paystack: number | null;
  /** Total of refunds waiting for a bank transfer. */
  refunds_to_transfer: number;
  minimum: number;
  low: ('flutterwave' | 'paystack')[];
  errors?: Record<string, string>;
}

export type SplitNotReadyReason = 'no_bank' | 'setup_failed' | 'waiting';

/** GET /admin/payments/subaccounts/readiness */
export interface SplitReadiness {
  settlement_mode: 'wallet' | 'split';
  /** Stores that can sell now (approved or verified, active). */
  total: number;
  /** Have a working Flutterwave subaccount: can still sell in split mode. */
  ready: number;
  /** Also have the Paystack backup. */
  backup_ready: number;
  /** Would stop taking orders in split mode. */
  not_ready: number;
  no_bank: number;
  setup_failed: number;
  waiting: number;
  /** Up to 50 of the not-ready stores, by name. */
  stores: {
    business_id: string;
    business_name: string;
    reason: SplitNotReadyReason;
    error: string | null;
  }[];
}

/** POST /admin/payments/subaccounts/sync */
export interface SubaccountSyncResult {
  checked: number;
  ready: number;
  backup_ready: number;
  failed: { business_id: string; error: string }[];
  remaining: number;
}

// The list route returns { data: rows } with no message, which the backend
// envelope wraps again (data.data). Accept either shape.
const rowsOf = (res: unknown): HeldRefund[] => {
  const outer = (res as { data?: unknown })?.data;
  if (Array.isArray(outer)) return outer as HeldRefund[];
  const inner = (outer as { data?: unknown })?.data;
  return Array.isArray(inner) ? (inner as HeldRefund[]) : [];
};

export const paymentsApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    getHeldRefunds: builder.query<HeldRefund[], HeldRefundStatus>({
      query: (status) => ({
        url: `/admin/payments/refunds?status=${status}`,
        method: 'GET',
      }),
      transformResponse: rowsOf,
      providesTags: ['HeldRefunds'],
    }),

    markRefundPaid: builder.mutation<
      ApiResponse<HeldRefund>,
      { reference: string; note: string }
    >({
      query: ({ reference, note }) => ({
        url: `/admin/payments/refunds/${encodeURIComponent(reference)}/paid`,
        method: 'PATCH',
        body: { note },
      }),
      invalidatesTags: ['HeldRefunds'],
    }),

    getSplitReadiness: builder.query<ApiResponse<SplitReadiness>, void>({
      query: () => ({
        url: '/admin/payments/subaccounts/readiness',
        method: 'GET',
      }),
      providesTags: ['SplitReadiness'],
    }),

    syncSubaccounts: builder.mutation<ApiResponse<SubaccountSyncResult>, void>({
      query: () => ({
        url: '/admin/payments/subaccounts/sync?limit=50',
        method: 'POST',
      }),
      invalidatesTags: ['SplitReadiness'],
    }),

    getFloatCheck: builder.query<ApiResponse<FloatCheck>, void>({
      query: () => ({ url: '/admin/payments/refunds/float', method: 'GET' }),
      providesTags: ['HeldRefunds'],
    }),
  }),
});

export const {
  useGetHeldRefundsQuery,
  useMarkRefundPaidMutation,
  useGetFloatCheckQuery,
  useGetSplitReadinessQuery,
  useSyncSubaccountsMutation,
} = paymentsApiSlice;
