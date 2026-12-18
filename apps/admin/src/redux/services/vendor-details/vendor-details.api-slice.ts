// Vendor Details API Slice
// RTK Query endpoints backing the admin "vendor details" page tables.
// The Qlozet backend is permissive/untyped for these read surfaces, so the
// shapes below are intentionally loose and the UI falls back to placeholders
// when a field is absent.

import { baseAPI } from '@/redux/api/base-api';
import { ApiResponse, PaginatedData, buildQueryString } from '../types';

/**
 * GET /admin/businesses/:id/wallet. Money is a number including 0; only a
 * genuinely absent value is null.
 */
export interface VendorWallet {
  business_id: string;
  business_name: string | null;
  has_wallet: boolean;
  currency: string;
  status: 'active' | 'suspended' | 'closed' | null;
  last_transaction_at: string | null;
  balance: number;
  pending_balance: number;
  owed_balance: number;
  /** Debt set aside from a checkout that is still being paid (split payments). */
  owed_reserved?: number;
  withdrawal_hold: number;
  available_to_withdraw: number;
  minimum_payout: number;
  lifetime: {
    gross: number;
    commission: number;
    net: number;
    released: number;
  };
  unreleased_earnings: number;
  awaiting_delivery: number;
  /** pending_balance minus the unreleased earnings rows; 0 when they agree. */
  pending_drift: number;
  next_release: { date: string; amount: number } | null;
  payouts: {
    total_withdrawn: number;
    in_flight: number;
    failed_count: number;
    count: number;
    last: {
      amount: number;
      status: string;
      reference: string;
      created_at: string;
    } | null;
  };
  payout_account: {
    linked: boolean;
    rail: string;
    bank_name: string | null;
    account_name: string | null;
    /** Masked: ******1234. */
    account_number: string | null;
  };
}

/** One line of a store's earnings statement. */
export interface StatementLine {
  kind: 'sale' | 'refund_taken' | 'debt_recovered' | 'paid_to_bank' | 'top_up';
  date: string;
  order_reference: string | null;
  description: string;
  gross: number | null;
  commission: number | null;
  /** + to the store, - taken from it. */
  amount: number;
  /** How a sale was paid: to the bank at the sale, via the wallet, or still held. */
  paid_via: 'bank' | 'wallet' | 'pending' | null;
  milestone?: string | null;
  reference?: string | null;
}

/** GET /admin/businesses/:id/statement, the same shape the vendor sees. */
export interface VendorStatement {
  period: { from: string; to: string };
  settlement_mode: 'wallet' | 'split';
  totals: {
    sales: number;
    commission: number;
    earned: number;
    paid_at_sale: number;
    taken_back: number;
    paid_to_bank: number;
  };
  wallet: { balance: number; pending_balance: number };
  /** limit 0 means no debt limit. */
  owed: { amount: number; being_recovered: number; limit: number };
  lines: StatementLine[];
}

export interface VendorProduct {
  _id: string;
  name?: string;
  images?: string[];
  price?: number;
  category?: string;
  tag?: string;
  tags?: string[];
  stock?: number;
  variants?: unknown[];
  status?: string;
  [key: string]: unknown;
}

/** One row of the admin "Top Products" table — sales stats + product facts. */
export interface VendorTopProduct {
  _id: string;
  name?: string;
  image?: string;
  kind?: string;
  status?: string;
  base_price?: number;
  discounted_price?: number | null;
  units_sold: number;
  orders: number;
  revenue: number;
}

export interface VendorActivity {
  _id: string;
  date?: string;
  createdAt?: string;
  user?: string;
  activityType?: string;
  type?: string;
  description?: string;
  amount?: number;
  status?: string;
  remarks?: string;
  [key: string]: unknown;
}

export interface VendorComplaint {
  _id: string;
  /** Owning business id — the only reliable way to scope tickets to a vendor. */
  business?: string;
  issue_type?: string;
  description?: string;
  createdAt?: string;
  status?: string;
  [key: string]: unknown;
}

/** The `{ chartType, title, series }` bundle GET /admin/businesses/:id/chart returns. */
export interface VendorChart {
  summary?: {
    totalOrders?: number;
    totalOrdersChange?: string;
    totalEarnings?: number;
    totalEarningsChange?: string;
    averageOrdersPerDay?: number;
    averageOrdersChange?: string;
    totalReturns?: number;
    totalReturnsChange?: string;
  };
  charts?: Record<
    string,
    {
      chartType?: string;
      title?: string;
      series?: {
        key?: string;
        name?: string;
        color?: string;
        data?: { label: string; value: number }[];
      }[];
    }
  >;
}

// Mirrors the Warehouse schema. This previously declared city/state/country
// and is_active — none of which the API sends, so the address line was always
// bare and the status was always absent.
export interface VendorWarehouse {
  _id: string;
  name?: string;
  address?: string;
  contact_name?: string;
  contact_phone?: string;
  contact_email?: string;
  status?: 'active' | 'inactive';
  [key: string]: unknown;
}

/** Fields an admin may edit on a vendor. Mirrors AdminUpdateBusinessDto. */
export interface AdminVendorUpdate {
  business_name?: string;
  business_email?: string;
  business_phone_number?: string;
  description?: string;
  website?: string;
  year_founded?: string;
  business_logo_url?: string;
  business_logo_svg_url?: string;
  cover_image_url?: string;
  /** Replaces the whole stored list, which is how the API treats it. */
  cac_document_url?: string[];
  business_address?: string;
  city?: string;
  state?: string;
  country?: string;
  zip_code?: string;
  payout_bank_name?: string;
  payout_account_number?: string;
  payout_account_name?: string;
}

export type VendorNoteKind = 'note' | 'flag';

export interface VendorNote {
  _id: string;
  body: string;
  kind: VendorNoteKind;
  resolved: boolean;
  author?: { _id?: string; full_name?: string; email?: string };
  resolved_by?: { _id?: string; full_name?: string; email?: string } | null;
  resolved_at?: string | null;
  createdAt?: string;
}

export interface VendorTableParams {
  businessId: string;
  page?: number;
  size?: number;
  status?: string;
  search?: string;
}

export const vendorDetailsApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    // Wallet, earnings and payouts for the Wallet section, in one read.
    getVendorWallet: builder.query<ApiResponse<VendorWallet>, string>({
      query: (businessId) => ({
        url: `/admin/businesses/${businessId}/wallet`,
        method: 'GET',
      }),
      providesTags: ['Transactions', 'VendorDashboard'],
    }),

    // Earnings statement for a date range (max 92 days, backend default 30).
    getVendorStatement: builder.query<
      ApiResponse<VendorStatement>,
      { businessId: string; from?: string; to?: string }
    >({
      query: ({ businessId, from, to }) => {
        const search = new URLSearchParams();
        if (from) search.set('from', from);
        if (to) search.set('to', to);
        const qs = search.toString();
        return {
          url: `/admin/businesses/${businessId}/statement${qs ? `?${qs}` : ''}`,
          method: 'GET',
        };
      },
      providesTags: ['Transactions', 'VendorDashboard'],
    }),

    // Vendor wallet ledger (Activity Log table).
    //
    // /transactions/vendor cannot serve this: it derives the business from the
    // caller's own token, so an admin calling it dereferenced an absent
    // business and got a 500. This route takes the id in the path.
    getVendorTransactions: builder.query<
      ApiResponse<PaginatedData<VendorActivity>>,
      VendorTableParams
    >({
      query: ({ businessId, ...params }) => ({
        url: `/admin/businesses/${businessId}/transactions${buildQueryString(params)}`,
        method: 'GET',
      }),
      providesTags: ['Transactions'],
    }),

    // Vendor charts — the same bundle the vendor app reads at /orders/chart,
    // scoped to the business in the path rather than the caller's token.
    getVendorChart: builder.query<ApiResponse<VendorChart>, string>({
      query: (businessId) => ({
        url: `/admin/businesses/${businessId}/chart`,
        method: 'GET',
      }),
      providesTags: ['VendorDashboard'],
    }),

    // A vendor's warehouses. /business/warehouse is scoped to the caller, so
    // the console could only show a count with nothing behind it.
    getVendorWarehouses: builder.query<
      ApiResponse<PaginatedData<VendorWarehouse>>,
      VendorTableParams
    >({
      query: ({ businessId, ...params }) => ({
        url: `/admin/businesses/${businessId}/warehouses${buildQueryString(params)}`,
        method: 'GET',
      }),
      providesTags: ['Business'],
    }),

    // Edit another business's profile. PATCH /business/profile only ever
    // updates the caller's own, so an admin had no way to correct a record.
    updateVendorProfile: builder.mutation<
      ApiResponse<unknown>,
      { businessId: string; patch: AdminVendorUpdate }
    >({
      query: ({ businessId, patch }) => ({
        url: `/admin/businesses/${businessId}`,
        method: 'PATCH',
        body: patch,
      }),
      invalidatesTags: ['Business', 'Businesses'],
    }),

    // Internal notes and flags. Never shown to the vendor.
    getVendorNotes: builder.query<
      ApiResponse<PaginatedData<VendorNote>>,
      VendorTableParams
    >({
      query: ({ businessId, ...params }) => ({
        url: `/admin/businesses/${businessId}/notes${buildQueryString(params)}`,
        method: 'GET',
      }),
      providesTags: ['VendorNotes'],
    }),

    addVendorNote: builder.mutation<
      ApiResponse<VendorNote>,
      { businessId: string; body: string; kind?: VendorNoteKind }
    >({
      query: ({ businessId, ...payload }) => ({
        url: `/admin/businesses/${businessId}/notes`,
        method: 'POST',
        body: payload,
      }),
      // A flag also flips the vendor's is_flagged, so the record and the list
      // both go stale.
      invalidatesTags: ['VendorNotes', 'Business', 'Businesses'],
    }),

    // These two take a note id and do not care what the note is about, so the
    // product detail page reuses them — hence ProductNotes in the invalidation.
    resolveVendorNote: builder.mutation<ApiResponse<VendorNote>, string>({
      query: (noteId) => ({
        url: `/admin/vendor-notes/${noteId}/resolve`,
        method: 'PATCH',
      }),
      invalidatesTags: [
        'VendorNotes',
        'ProductNotes',
        'Business',
        'Businesses',
      ],
    }),

    deleteVendorNote: builder.mutation<ApiResponse<unknown>, string>({
      query: (noteId) => ({
        url: `/admin/vendor-notes/${noteId}`,
        method: 'DELETE',
      }),
      invalidatesTags: [
        'VendorNotes',
        'ProductNotes',
        'Business',
        'Businesses',
      ],
    }),

    // Raises a support ticket against the vendor — the console already has a
    // queue and a detail screen for tickets.
    escalateVendor: builder.mutation<
      ApiResponse<{ _id?: string }>,
      { businessId: string; issue_type: string; description: string }
    >({
      query: ({ businessId, ...payload }) => ({
        url: `/admin/businesses/${businessId}/escalate`,
        method: 'POST',
        body: payload,
      }),
      invalidatesTags: ['Tickets'],
    }),

    // Products belonging to a vendor (Top Products table)
    //
    // NOT /products/by-vendor: that endpoint takes no business id at all (its
    // params are kind/page/size) and resolves the vendor from the caller's own
    // JWT, so an admin — who has no business on their session — gets
    // "Vendor business ID is missing from your session".
    //
    // The filter param is `business_id`, not `businessId`. An unrecognised
    // param is silently ignored rather than rejected, so the camelCase spelling
    // returned every product on the platform under one vendor's heading.
    getVendorProducts: builder.query<
      ApiResponse<PaginatedData<VendorProduct>>,
      VendorTableParams
    >({
      query: ({ businessId, page, size, search }) => ({
        url: `/products${buildQueryString({
          business_id: businessId,
          page,
          size,
          search: search || undefined,
        })}`,
        method: 'GET',
      }),
      providesTags: ['Products'],
    }),

    // TOP products for a vendor, ranked by real sales (aggregated from order
    // items server-side — products carry no sold counter, so the plain
    // /products listing cannot rank them).
    getVendorTopProducts: builder.query<
      ApiResponse<VendorTopProduct[]>,
      /** `days` ranks only orders placed in that window; omit for all time. */
      { businessId: string; limit?: number; days?: number }
    >({
      query: ({ businessId, limit = 25, days }) => ({
        url: `/admin/businesses/${businessId}/top-products${buildQueryString({ limit, days })}`,
        method: 'GET',
      }),
      providesTags: ['Products'],
    }),

    // Wallet activity / transactions for a vendor (Activity Log table)
    //
    // TODO(api): there is no admin-visible endpoint for another vendor's
    // transactions. `/transactions/vendor` is session-scoped exactly like
    // /products/by-vendor and fails with "Cannot read properties of undefined
    // (reading 'toString')" when the caller has no business. Kept pointing at
    // it so the table surfaces a real error instead of silently showing
    // somebody else's ledger; it needs a backend endpoint to work.
    getVendorActivityLog: builder.query<
      ApiResponse<PaginatedData<VendorActivity>>,
      VendorTableParams
    >({
      query: ({ businessId, page, size, status }) => ({
        url: `/transactions/vendor${buildQueryString({
          businessId,
          page,
          size,
          status: status ?? 'all',
        })}`,
        method: 'GET',
      }),
      providesTags: ['Transactions'],
    }),

    // Complaints / tickets raised against a vendor (Complaint table)
  }),
});

export const {
  useGetVendorProductsQuery,
  useGetVendorTopProductsQuery,
  useGetVendorActivityLogQuery,
  useGetVendorTransactionsQuery,
  useGetVendorWalletQuery,
  useGetVendorStatementQuery,
  useGetVendorChartQuery,
  useGetVendorWarehousesQuery,
  useUpdateVendorProfileMutation,
  useGetVendorNotesQuery,
  useAddVendorNoteMutation,
  useResolveVendorNoteMutation,
  useDeleteVendorNoteMutation,
  useEscalateVendorMutation,
} = vendorDetailsApiSlice;
