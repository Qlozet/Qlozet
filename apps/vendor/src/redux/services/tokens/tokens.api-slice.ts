// Tokens API Slice
// RTK Query service for the Qlozet "Tokens" tag (platform measurement tokens).

import { baseAPI } from '@/redux/api/base-api';
import { ApiResponse } from '../types';

export interface TokenBalance {
  balance?: number;
  active_tokens?: number;
  tokens?: number;
  currency?: string;
  [key: string]: unknown;
}

/** A pack on sale (GET /token/packs): admin-set, priced by the server. */
export interface TokenPack {
  id: string;
  name: string;
  tokens: number;
  bonus_tokens: number;
  total_tokens: number;
  price_ngn: number;
  tag: string | null;
  /** About how many AI designs the pack covers. */
  designs: number | null;
}

export interface TokenPacksResponse {
  packs: TokenPack[];
  design_token_price: number;
}

/** Buy a pack by id; the server sets the price and the tokens. */
export type PurchaseTokensRequest = { pack_id: string };

/** POST /token/vendor/checkout: a card payment for a pack (split payments). */
export interface TokenCheckout {
  reference: string;
  amount: number;
  tokens: number;
  /** Send the browser here; it comes back to /wallet?reference=… */
  authorization_url?: string;
}

/** GET /token/checkout/:reference */
export interface TokenCheckoutStatus {
  reference: string;
  /** 'success' once paid; anything else means not confirmed yet. */
  status: string;
  tokens_added: number;
  balance: unknown;
}

/**
 * The card return lands on /wallet?reference=…, the same place a wallet
 * top-up returns to. The reference is remembered here before leaving so the
 * wallet page knows to confirm a token purchase instead.
 */
export const TOKEN_CHECKOUT_KEY = 'qlozet.vendor.tokenCheckout';

// ---- API Slice ----
export const tokensApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    // GET /token/packs — the packs on sale (public, admin-set)
    getTokenPacks: builder.query<TokenPacksResponse, void>({
      query: () => ({ url: '/token/packs', method: 'GET' }),
      // The backend wraps every response: { statusCode, message, data }.
      transformResponse: (res: ApiResponse<TokenPacksResponse>) =>
        res?.data ?? { packs: [], design_token_price: 45 },
    }),

    // GET /token/balance — active token balance
    getTokenBalance: builder.query<ApiResponse<TokenBalance>, void>({
      query: () => ({ url: '/token/balance', method: 'GET' }),
      providesTags: ['TokenBalance'],
    }),

    // POST /token/vendor/purchase — purchase tokens for the vendor business
    purchaseVendorTokens: builder.mutation<
      ApiResponse<unknown>,
      PurchaseTokensRequest
    >({
      query: (body) => ({
        url: '/token/vendor/purchase',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['TokenBalance', 'WalletBalance', 'Transaction'],
    }),

    // POST /token/vendor/checkout: buy a pack by card (split payments)
    startVendorTokenCheckout: builder.mutation<
      ApiResponse<TokenCheckout>,
      PurchaseTokensRequest
    >({
      query: (body) => ({
        url: '/token/vendor/checkout',
        method: 'POST',
        body,
      }),
    }),

    // GET /token/checkout/:reference: confirm a card purchase, tokens land once
    confirmTokenCheckout: builder.query<
      ApiResponse<TokenCheckoutStatus>,
      string
    >({
      query: (reference) => ({
        url: `/token/checkout/${encodeURIComponent(reference)}`,
        method: 'GET',
      }),
      keepUnusedDataFor: 0,
    }),

    // POST /token/customer/purchase — purchase tokens for a customer
    purchaseCustomerTokens: builder.mutation<
      ApiResponse<unknown>,
      PurchaseTokensRequest
    >({
      query: (body) => ({
        url: '/token/customer/purchase',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['TokenBalance', 'WalletBalance', 'Transaction'],
    }),
  }),
});

// ---- Hooks ----
export const {
  useGetTokenPacksQuery,
  useGetTokenBalanceQuery,
  usePurchaseVendorTokensMutation,
  usePurchaseCustomerTokensMutation,
  useStartVendorTokenCheckoutMutation,
  useLazyConfirmTokenCheckoutQuery,
} = tokensApiSlice;
