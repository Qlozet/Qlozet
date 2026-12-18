// Settings API Slice
// RTK Query service for admin platform settings & token price.
//
// The shapes below mirror the backend's PlatformSettings schema
// (qlozet-backend/src/modules/platform/schema/platformSettings.schema.ts) and
// were checked field-for-field against the deployed spec at
// /api-docs-json: `UpdatePlatformSettingsDto` documents these same 27 fields,
// `token_price` included.
//
// Names have to match the schema exactly. PlatformService.update() hands the
// body straight to `findOneAndUpdate`, so a key the schema does not know is
// dropped by Mongoose's strict mode and the call still answers 200 — a typo
// here saves nothing and reports success.

import { baseAPI } from '@/redux/api/base-api';
import { ApiResponse } from '../types';

export type PayoutCycle = 'weekly' | 'bi-weekly' | 'monthly';

/** Commission is either a percentage of the item price or a flat naira amount. */
export type CommissionType = 'percent' | 'fixed';

/**
 * How a newly published listing reaches the shop. review_first: hidden until
 * approved. live_first: visible at once while it waits for review.
 */
export type ListingReviewMode = 'review_first' | 'live_first';

/**
 * How vendors are verified. qoreid: the hosted identity checks, then an admin
 * decides. manual: the vendor gives their CAC number and a bank-confirmed
 * payout account, and the team checks each one by hand.
 */
export type VendorVerificationMode = 'qoreid' | 'manual';

export interface ListingReviewImpact {
  mode: ListingReviewMode;
  /** Published listings still waiting for review (hidden under review_first). */
  published_awaiting_review: number;
}

export interface TokenPrice {
  /** Set by an administrator — the price of one token in USD. */
  usd: { amount: number; currency: string };
  /**
   * Derived, not entered: a 3AM cron (and POST /admin/refresh-token-price)
   * converts `usd.amount` at the day's FX rate and rounds to whole kobo.
   */
  ngn: { amount: number; currency: string; last_updated?: string };
}

export interface PlatformSettings {
  _id?: string;

  // Payouts
  payout_cycle: PayoutCycle;
  minimum_payout: number;
  payout_delay_days: number;
  auto_release_days: number;
  tailored_order_upfront_percent: number;
  /** Share of a confirmed custom item a customer forfeits by cancelling; paid to the tailor. */
  custom_cancellation_fee_percent: number;
  reservation_fee_percent: number;

  // Commission, fees and tax
  platform_commission_type: CommissionType;
  platform_commission_percent: number;
  platform_commission_flat: number;
  payment_handling_fee_percent: number;
  payment_handling_fee_flat: number;
  tax_percent: number;

  // Order lifecycle
  auto_reject_hours: number;
  return_window_days: number;
  late_penalty_percent_per_day: number;
  late_penalty_max_percent: number;
  abandon_after_days: number;
  /** Days to ship an item with no turnaround of its own, from confirmation. */
  default_turnaround_days?: number;
  /** Unanswered return requests are approved after this many days (0 = never). */
  return_auto_approve_days?: number;
  return_send_back_cap?: number;

  // Product image rules (enforced by the upload endpoints)
  product_image_min_short_edge: number;
  product_image_max_mb: number;

  // Availability
  low_stock_threshold: number;
  low_fabric_yards: number;

  /** Optional because backends deployed before the setting don't return it. */
  listing_review_mode?: ListingReviewMode;

  /**
   * Saving 'qoreid' starts the clock for manually approved vendors (and tells
   * them): they keep selling for `manual_verification_grace_days`, then are
   * paused until they finish the identity checks. Optional because backends
   * deployed before the setting don't return them.
   */
  vendor_verification_mode?: VendorVerificationMode;
  /** Days a manually approved vendor has to finish the QoreID checks (1–180). */
  manual_verification_grace_days?: number;

  // AI + tokens
  token_price: TokenPrice;
  /** What people can buy (backend wallets/token-packs.ts). Unset = defaults. */
  token_packs?: {
    id?: string;
    name: string;
    tokens: number;
    bonus_tokens: number;
    price_ngn: number;
    tag: string | null;
    active: boolean;
  }[];
  image_measurement_token_price: number;
  video_measurement_token_price: number;
  outfit_generation_token_price: number;
  edit_garment_token_price: number;
  run_prediction_token_price: number;
  ai_ask_token_price: number;
  analyze_reference_token_price: number;
  /** Tokens a store pays per custom-style sketch. Optional: older backends don't return it. */
  style_sketch_token_price?: number;
  /** Tokens for a back view. null/absent = the edit price. */
  back_view_token_price?: number | null;
  /** How style sketches are drawn. null/absent = the server's STYLE_IMAGE_QUALITY. */
  style_sketch_quality?: 'low' | 'medium' | null;
  ai_ask_requires_auth: boolean;

  // Token rewards (0 = off). Optional because backends deployed before the
  // feature don't return them.
  /** Tokens granted to a customer at registration. */
  customer_signup_token_reward?: number;
  /** Tokens granted to a vendor business on its first approval. */
  vendor_signup_token_reward?: number;
  /** Tokens granted to the customer once an order is delivered and can't be returned. */
  order_payment_token_reward?: number;
  /** Tokens given back when a customer orders a design they paid AI tokens to make. */
  design_order_token_reward?: number;

  // Question limits (0 = no limit). Optional for the same reason.
  /** Questions one shopper may ask the stylist in a day. */
  ai_ask_daily_limit?: number;
  /** Questions one store may ask its assistant in a month. */
  assistant_monthly_limit?: number;

  /** Courier transit buffer behind the PDP "Estimated delivery" range. */
  delivery_transit_min_days?: number;
  delivery_transit_max_days?: number;

  /** Max vendors with an active quote request per bespoke design. */
  max_quote_vendors_per_design?: number;

  // Multi-currency & international payments. Optional because backends
  // deployed before the feature don't return them.
  /** Group/consolidation currency for platform revenue. */
  base_currency?: string;
  /** Currencies customers can browse/pay in (config-level; no UI editor yet). */
  supported_currencies?: string[];
  /** FX spread over mid-market locked into international checkout rates. */
  fx_markup_percent?: number;
  /** Charge processor per currency (config-level; no UI editor yet). */
  currency_processor_map?: Record<string, string>;
  /** Kill-switch: routes non-NGN card charges to Stripe when on. */
  stripe_enabled?: boolean;
  /** Bespoke: share of the quote paid at acceptance (0/100 = pay in full). */
  bespoke_deposit_percent?: number;
  /** Bespoke: days to pay the balance after the finished-piece photos. */
  bespoke_balance_days?: number;
  /** Provider naira checkouts try first; the other takes over if it fails. */
  naira_processor?: 'paystack' | 'flutterwave';
  /** Lets Flutterwave take naira payments (backend also needs its key). */
  flutterwave_enabled?: boolean;
  /** Sends a payout through Flutterwave when Paystack refuses it. */
  flutterwave_payouts_enabled?: boolean;
  /**
   * How stores get paid. 'wallet': Qlozet collects and pays out 14 days later.
   * 'split': each card payment sends the store's share to its own subaccount.
   * Switched from the Split payments card, never the tab's Save.
   */
  settlement_mode?: 'wallet' | 'split';
  /** Split mode: ₦ a store may owe before its listings stop selling (0 = no limit). */
  split_debt_limit?: number;

  createdAt?: string;
  updatedAt?: string;
}

/**
 * PATCH is a partial update, so only the fields an administrator actually
 * changed need to travel.
 *
 * `token_price` is the exception: Mongoose `$set`s a nested object wholesale,
 * so sending `{ token_price: { usd } }` would wipe the NGN half. Send the
 * complete object whenever the USD price changes.
 */
export type UpdatePlatformSettingsRequest = Partial<PlatformSettings>;

/** One setting a save changed (backend platform/settings-diff.ts). */
export interface SettingsHistoryChange {
  /** Top-level key, or a dotted path for nested values (token_price.ngn.amount). */
  key: string;
  from: unknown;
  to: unknown;
}

/** One save, newest first in GET /admin/settings/history. */
export interface SettingsHistoryEntry {
  id: string;
  at: string;
  by: { id: string | null; name: string; email: string | null };
  source: 'settings' | 'token_price_refresh';
  changes: SettingsHistoryChange[];
}

export interface SettingsHistoryPage {
  items: SettingsHistoryEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface SettingsHistoryRequest {
  /** Only entries touching these settings (nested paths included). */
  keys?: string[];
  limit?: number;
}

export const settingsApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    // Current platform settings. The backend seeds a document on first read,
    // so this never 404s on a fresh environment.
    getPlatformSettings: builder.query<ApiResponse<PlatformSettings>, void>({
      query: () => ({
        url: '/admin/settings',
        method: 'GET',
      }),
      providesTags: ['PlatformSettings'],
    }),

    // How many published listings are waiting for review, i.e. what review
    // first hides. Re-read after every settings save.
    getListingReviewImpact: builder.query<
      ApiResponse<ListingReviewImpact>,
      void
    >({
      query: () => ({
        url: '/admin/settings/listing-review-impact',
        method: 'GET',
      }),
      providesTags: ['PlatformSettings'],
    }),

    // Who changed what and when. Tagged with the settings, so every save
    // (and token price refresh) re-reads it.
    getSettingsHistory: builder.query<
      ApiResponse<SettingsHistoryPage>,
      SettingsHistoryRequest
    >({
      query: ({ keys, limit = 20 }) => ({
        url: '/admin/settings/history',
        method: 'GET',
        params: {
          ...(keys?.length ? { keys: keys.join(',') } : {}),
          limit,
        },
      }),
      providesTags: ['PlatformSettings'],
    }),

    updatePlatformSettings: builder.mutation<
      ApiResponse<PlatformSettings>,
      UpdatePlatformSettingsRequest
    >({
      query: (body) => ({
        url: '/admin/settings',
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['PlatformSettings'],
    }),

    // Re-converts the USD token price at today's rate. It writes to the same
    // settings document, so the whole form has to be re-read afterwards.
    refreshTokenPrice: builder.mutation<ApiResponse<TokenPrice>, void>({
      query: () => ({
        url: '/admin/refresh-token-price',
        method: 'POST',
      }),
      invalidatesTags: ['TokenPrice', 'PlatformSettings'],
    }),
  }),
});

export const {
  useGetPlatformSettingsQuery,
  useGetSettingsHistoryQuery,
  useGetListingReviewImpactQuery,
  useUpdatePlatformSettingsMutation,
  useRefreshTokenPriceMutation,
} = settingsApiSlice;
