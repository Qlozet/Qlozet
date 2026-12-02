// Waitlist API Slice
// The pre-launch waitlist (backend GET /admin/waitlist): staff only, a
// customers page in the permission grid since it is contact details.

import { baseAPI } from '@/redux/api/base-api';
import { ApiResponse, buildQueryString } from '../types';

export type WaitlistType = 'customer' | 'vendor';

export interface WaitlistEntry {
  type: WaitlistType;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  businessName: string | null;
  businessType: string | null;
  createdAt: string | null;
  /** The referral link they came in on (?ref= on the landing site). */
  ref?: string | null;
  /** They have since made an account of the same type with this email. */
  signed_up: boolean;
  /** Random-letter name or a dotted-up email (backend waitlist-bot.ts). */
  likely_bot?: boolean;
}

export interface WaitlistPage {
  data: WaitlistEntry[];
  page: number;
  size: number;
  total_items: number;
  has_next_page: boolean;
  /** The whole list, not the current filter. Counts people; bots apart. */
  totals: {
    total: number;
    customers: number;
    vendors: number;
    this_week: number;
    likely_bots: number;
  };
}

export interface WaitlistParams {
  type?: 'all' | WaitlistType;
  search?: string;
  /** 'people' (default) hides likely bots; 'bots' shows only them. */
  show?: 'people' | 'bots';
  /** Only people from this referral link. */
  ref?: string;
  page?: number;
  size?: number;
}

/** Sign-ups per referral link (backend GET /admin/waitlist/links). */
export interface WaitlistLinkRow {
  ref: string;
  people: number;
  customers: number;
  vendors: number;
  /** People from this link who have since made an account. */
  signed_up: number;
  /** Entries from this link the bot rule left out of the counts. */
  likely_bots: number;
  last_joined: string | null;
  /** Accounts made through this link on the web, waitlist or not. */
  shopper_accounts: number;
  store_accounts: number;
  /** Joins and accounts that came while the link was paused (not counted). */
  while_paused: number;
  /** Saved in the console. A code used but never saved has saved: false. */
  saved: boolean;
  /** Who the link is for; null when not saved. */
  name: string | null;
  /** Which waitlist the link opens. */
  target: WaitlistLinkTarget;
  note: string;
  paused: boolean;
  created_by_name: string | null;
  created_at: string | null;
}

export type WaitlistLinkTarget = 'customer' | 'vendor';

export interface CreateWaitlistLinkRequest {
  name: string;
  /** Made from the name when left out. */
  code?: string;
  target: WaitlistLinkTarget;
  note?: string;
}

export interface UpdateWaitlistLinkRequest {
  code: string;
  name?: string;
  target?: WaitlistLinkTarget;
  note?: string;
  paused?: boolean;
}

/**
 * Same rule as the backend (waitlist-ref.ts) and the landing site: lower
 * case letters, digits, - and _, 2 to 40 long. null when it can't be a code.
 */
export function cleanRefCode(raw: string): string | null {
  const code = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '')
    .replace(/^[-_]+/, '')
    .slice(0, 40);
  return /^[a-z0-9][a-z0-9_-]{1,39}$/.test(code) ? code : null;
}

/** The link to hand over: the shopper or the vendor waitlist, with the code. */
export function waitlistLinkUrl(
  code: string,
  target: WaitlistLinkTarget = 'customer'
): string {
  return target === 'vendor'
    ? `https://www.qlozet.app/vendor/waitlist?ref=${code}`
    : `https://www.qlozet.app/waitlist?ref=${code}`;
}

/**
 * Every address an influencer can share for one code: their waitlist, and
 * the shop and store sign-up pages (both sites keep ?ref= for 30 days).
 */
export function referralLinkOptions(
  code: string,
  target: WaitlistLinkTarget = 'customer'
): { label: string; url: string }[] {
  return [
    {
      label:
        target === 'vendor' ? 'Store waitlist link' : 'Shopper waitlist link',
      url: waitlistLinkUrl(code, target),
    },
    {
      label: 'Shop sign-up link',
      url: `https://shop.qlozet.app/auth/register?ref=${code}`,
    },
    {
      label: 'Store sign-up link',
      url: `https://vendor.qlozet.app/auth/sign-up?ref=${code}`,
    },
  ];
}

export const waitlistApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    getWaitlist: builder.query<WaitlistPage, WaitlistParams>({
      query: (params) => ({
        url: `/admin/waitlist${buildQueryString({ ...params })}`,
        method: 'GET',
      }),
      transformResponse: (res: ApiResponse<WaitlistPage>) => res.data,
      providesTags: ['Waitlist'],
    }),

    getWaitlistLinks: builder.query<WaitlistLinkRow[], void>({
      query: () => ({ url: '/admin/waitlist/links', method: 'GET' }),
      transformResponse: (res: ApiResponse<{ data: WaitlistLinkRow[] }>) =>
        res.data?.data ?? [],
      providesTags: ['Waitlist'],
    }),

    // Saves an influencer's link; needs Customers → Create. 409 on a taken code.
    createWaitlistLink: builder.mutation<
      { code: string },
      CreateWaitlistLinkRequest
    >({
      query: (body) => ({ url: '/admin/waitlist/links', method: 'POST', body }),
      transformResponse: (res: ApiResponse<{ data: { code: string } }>) =>
        res.data?.data ?? (res.data as unknown as { code: string }),
      invalidatesTags: ['Waitlist'],
    }),

    // Rename, retarget, note, or pause; needs Customers → Edit.
    updateWaitlistLink: builder.mutation<unknown, UpdateWaitlistLinkRequest>({
      query: ({ code, ...body }) => ({
        url: `/admin/waitlist/links/${encodeURIComponent(code)}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Waitlist'],
    }),

    // Deletes every likely-bot entry; needs Customers → Delete.
    deleteWaitlistBots: builder.mutation<{ deleted: number }, void>({
      query: () => ({ url: '/admin/waitlist/bots', method: 'DELETE' }),
      transformResponse: (res: ApiResponse<{ deleted: number }>) => res.data,
      invalidatesTags: ['Waitlist'],
    }),

    // The same filter as a CSV file; the page turns the text into a download.
    exportWaitlist: builder.query<
      string,
      Pick<WaitlistParams, 'type' | 'search' | 'show' | 'ref'>
    >({
      query: (params) => ({
        url: `/admin/waitlist/export${buildQueryString({ ...params })}`,
        method: 'GET',
        responseHandler: 'text',
      }),
      keepUnusedDataFor: 0,
    }),
  }),
});

export const {
  useGetWaitlistQuery,
  useGetWaitlistLinksQuery,
  useCreateWaitlistLinkMutation,
  useUpdateWaitlistLinkMutation,
  useLazyExportWaitlistQuery,
  useDeleteWaitlistBotsMutation,
} = waitlistApiSlice;
