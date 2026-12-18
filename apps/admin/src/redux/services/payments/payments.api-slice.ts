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
} = paymentsApiSlice;
