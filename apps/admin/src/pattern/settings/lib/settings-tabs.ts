// The platform settings catalogue.
//
// Every field here exists on the backend's PlatformSettings schema, and the
// help text is drawn from what the API actually does with the value — these
// numbers drive payouts, order expiry and AI billing, so an administrator
// editing one deserves to know what it moves.
//
// `label` is what the nav and SettingsContent switch on; `slug` is what appears
// in the URL as `?tab=...`, so the active section survives a reload, can be
// linked to directly, and works with the browser's back button.

import type { PlatformSettings } from '@/redux/services/settings/settings.api-slice';

/**
 * The USD token price is nested (`token_price.usd.amount`) while every other
 * field is top level, so it carries a path rather than a key.
 */
export const TOKEN_PRICE_USD_KEY = 'token_price.usd.amount';

export type SettingsFieldKey =
  | Exclude<
      keyof PlatformSettings,
      | '_id'
      | 'createdAt'
      | 'updatedAt'
      | 'token_price'
      // Non-scalar multi-currency config — API-editable, no field editor yet.
      | 'supported_currencies'
      | 'currency_processor_map'
    >
  | typeof TOKEN_PRICE_USD_KEY;

export type SettingsFieldKind = 'number' | 'select' | 'switch';

/** Drives the input's adornment and its validation ceiling. */
export type SettingsUnit =
  | 'percent'
  | 'naira'
  | 'usd'
  | 'days'
  | 'hours'
  | 'units'
  | 'yards'
  | 'tokens'
  | 'questions'
  | 'pixels'
  | 'megabytes';

export interface SettingsFieldOption {
  value: string;
  label: string;
}

export interface SettingsFieldSpec {
  key: SettingsFieldKey;
  label: string;
  help: string;
  kind: SettingsFieldKind;
  unit?: SettingsUnit;
  min?: number;
  max?: number;
  step?: number;
  /** Rejects a fractional value — days, hours and unit counts are whole. */
  integer?: boolean;
  /**
   * A number that may be left empty: empty saves null, which the backend reads
   * as "use the fallback" (named in `placeholder`). Otherwise empty is an error.
   */
  optional?: boolean;
  /** Shown in an empty field; says what an empty optional field means. */
  placeholder?: string;
  options?: SettingsFieldOption[];
  /**
   * A select option that saves null ("use the fallback"). A select item can't
   * hold an empty value, so the fallback is an option of its own.
   */
  nullValue?: string;
  /**
   * The field only bites while a sibling holds this value. It stays editable
   * and still saves; it just reads as inactive, because a commission type of
   * 'percent' does not stop the flat amount from being stored.
   */
  activeWhen?: { key: SettingsFieldKey; equals: string };
}

export interface SettingsSectionSpec {
  id: string;
  title: string;
  description: string;
  fields: SettingsFieldSpec[];
}

export interface SettingsTab {
  label: string;
  slug: string;
  description: string;
  sections: SettingsSectionSpec[];
}

const PERCENT = {
  kind: 'number',
  unit: 'percent',
  min: 0,
  max: 100,
  step: 0.25,
} as const;
const NAIRA = { kind: 'number', unit: 'naira', min: 0, step: 100 } as const;
const TOKENS = {
  kind: 'number',
  unit: 'tokens',
  min: 0,
  step: 1,
  integer: true,
} as const;
const QUESTIONS = {
  kind: 'number',
  unit: 'questions',
  min: 0,
  step: 1,
  integer: true,
} as const;

export const SETTINGS_TABS: SettingsTab[] = [
  {
    label: 'Payouts',
    slug: 'payouts',
    description:
      'When a vendor gets paid, how much has to have accrued first, and what customers give up by cancelling custom work.',
    sections: [
      {
        id: 'payout-schedule',
        title: 'Payout schedule',
        description:
          'Earnings become available 14 days after the customer pays, on every order, and are never held for delivery, returns or disputes (Paystack does not allow conditional holds). The 14 days is fixed in the backend and published in the Terms and vendor agreement. Vendors withdraw whenever they choose.',
        fields: [
          // payout_cycle is not shown: nothing reads it. Vendors withdraw
          // their available balance whenever they choose; a setting that
          // moves nothing misleads whoever changes it.
          {
            key: 'minimum_payout',
            label: 'Minimum payout',
            help: 'A balance under this is carried to the next cycle rather than paid.',
            ...NAIRA,
          },
        ],
      },
      {
        id: 'custom-order-milestones',
        title: 'Custom orders',
        description:
          'Bespoke orders are paid in two parts: a deposit when the customer accepts the quote, and the balance when the tailor sends photos of the finished piece. Each part reaches the tailor 14 days after it is paid.',
        fields: [
          {
            key: 'bespoke_deposit_percent',
            label: 'Bespoke deposit',
            help: 'Share of the tailor’s quote charged when the customer accepts it. The rest is charged when the tailor sends finished-piece photos, and the tailor ships once it is paid. Fabric from another vendor is always paid in full up front. 0 or 100 charges the whole quote at acceptance.',
            ...PERCENT,
            step: 5,
          },
          {
            key: 'bespoke_balance_days',
            label: 'Time to pay the balance',
            help: 'Days the customer has to pay after the photos arrive (paused while they ask for changes). Reminders go out on days 2 and 5. If it passes unpaid, the order closes and the tailor keeps the deposit.',
            kind: 'number',
            unit: 'days',
            min: 1,
            max: 60,
            step: 1,
            integer: true,
          },
          {
            key: 'custom_cancellation_fee_percent',
            label: 'Cancellation fee after confirmation',
            help: 'Share of a custom or bespoke item a customer gives up by cancelling after the tailor confirmed it. Paid to the tailor; the rest is refunded. Cancelling before confirmation, or anything the vendor causes, stays free. 0 makes cancelling always free.',
            ...PERCENT,
          },
          {
            key: 'reservation_fee_percent',
            label: 'Reservation fee',
            help: 'Share of the order total a customer pays to reserve a slot.',
            ...PERCENT,
          },
        ],
      },
    ],
  },
  {
    label: 'Commission & fees',
    slug: 'commission',
    description:
      "What the platform keeps from each order. These feed the earnings breakdown on every vendor's wallet.",
    sections: [
      {
        id: 'platform-commission',
        title: 'Platform commission',
        description:
          'Taken off the item price before the vendor’s earnings are computed.',
        fields: [
          {
            key: 'platform_commission_type',
            label: 'Commission type',
            help: 'Charge a percentage of the item price, or a flat amount per item.',
            kind: 'select',
            options: [
              { value: 'percent', label: 'Percentage of price' },
              { value: 'fixed', label: 'Flat amount' },
            ],
          },
          {
            key: 'platform_commission_percent',
            label: 'Commission rate',
            help: 'Applied when the commission type is a percentage.',
            ...PERCENT,
            activeWhen: { key: 'platform_commission_type', equals: 'percent' },
          },
          {
            key: 'platform_commission_flat',
            label: 'Flat commission',
            help: 'Applied when the commission type is a flat amount.',
            ...NAIRA,
            activeWhen: { key: 'platform_commission_type', equals: 'fixed' },
          },
        ],
      },
      {
        id: 'fees-and-tax',
        title: 'Handling fees & tax',
        description:
          'Deducted alongside commission. The percentage and flat handling fees both apply — set one to zero to use only the other.',
        fields: [
          {
            key: 'payment_handling_fee_percent',
            label: 'Handling fee rate',
            help: 'Percentage of the order total kept to cover payment gateway charges.',
            ...PERCENT,
          },
          {
            key: 'payment_handling_fee_flat',
            label: 'Flat handling fee',
            help: 'Fixed charge added to the handling fee on every order.',
            ...NAIRA,
          },
          {
            key: 'tax_percent',
            label: 'Tax',
            help: 'Percentage of the order total withheld as tax.',
            ...PERCENT,
          },
        ],
      },
    ],
  },
  {
    label: 'Payments',
    slug: 'payments',
    description:
      'Which provider takes naira card payments and which takes over when it fails, plus international cards through Stripe.',
    sections: [
      {
        id: 'naira-payments',
        title: 'Naira card payments',
        description:
          'Naira checkouts (orders, custom orders, wallet top-ups and reservation fees) go to the main provider. If it cannot start a payment, the customer is sent to the other one, and the failed provider is skipped for five minutes. Each payment is checked and refunded with the provider that took it.',
        fields: [
          {
            key: 'naira_processor',
            label: 'Main provider',
            help: 'Tried first for every naira card payment. The other provider is only used when this one fails, and only if Flutterwave is switched on below.',
            kind: 'select',
            options: [
              { value: 'paystack', label: 'Paystack' },
              { value: 'flutterwave', label: 'Flutterwave' },
            ],
          },
          {
            key: 'flutterwave_enabled',
            label: 'Use Flutterwave',
            help: 'On, Flutterwave takes payments when it is the main provider or when Paystack fails. Leave off until Flutterwave has approved the account for live payments. Needs the Flutterwave keys on the backend.',
            kind: 'switch',
          },
          {
            key: 'flutterwave_payouts_enabled',
            label: 'Pay vendors through Flutterwave as a backup',
            help: 'Payouts go through Paystack. On, a payout Paystack refuses (for example, not enough Paystack balance because customers paid through Flutterwave) is sent through Flutterwave instead. A Paystack timeout never switches, so a vendor is never paid twice.',
            kind: 'switch',
          },
        ],
      },
      {
        id: 'international-payments',
        title: 'International payments',
        description:
          'Customers browsing in USD pay by card through Stripe when this is on; when off (or if Stripe is unreachable) their card is charged in naira via Paystack instead — checkout never blocks.',
        fields: [
          {
            key: 'stripe_enabled',
            label: 'Enable Stripe (international cards)',
            help: 'On, USD card payments charge through Stripe. Off is the kill-switch — every charge routes to Paystack in naira. Requires the Stripe keys to be configured on the backend.',
            kind: 'switch',
          },
          {
            key: 'fx_markup_percent',
            label: 'FX markup',
            help: 'Spread over the mid-market rate locked into an international checkout. Covers rate movement and is kept by the platform.',
            ...PERCENT,
          },
        ],
      },
      {
        id: 'split-payments',
        title: 'Split payments',
        description:
          "Only used while split payments are on (see the card above). Refunds come out of the store's next sales; past this limit its listings stop selling until it pays.",
        fields: [
          {
            key: 'split_debt_limit',
            label: 'Most a store may owe',
            help: "A store owing more than this from refunds, penalties and chargebacks can't be bought from until it pays some back. 0 means no limit.",
            ...NAIRA,
            integer: true,
          },
        ],
      },
      {
        id: 'reporting-currency',
        title: 'Reporting',
        description:
          'How platform revenue is consolidated across the Nigerian and US entities.',
        fields: [
          {
            key: 'base_currency',
            label: 'Group currency',
            help: 'The currency platform revenue (commission + FX spread) is consolidated in for reporting. Does not affect what customers or vendors see.',
            kind: 'select',
            options: [
              { value: 'USD', label: 'US Dollar (USD)' },
              { value: 'NGN', label: 'Naira (NGN)' },
            ],
          },
        ],
      },
    ],
  },
  {
    label: 'Orders',
    slug: 'orders',
    description:
      'How long an order waits on a vendor, how long a customer can return, and what a late delivery costs.',
    sections: [
      {
        id: 'order-lifecycle',
        title: 'Order lifecycle',
        description:
          'An order a vendor never answers is rejected automatically; a delivered order can be returned inside the window.',
        fields: [
          {
            key: 'auto_reject_hours',
            label: 'Auto-reject after',
            help: 'Hours a new order waits for the vendor before it is rejected on their behalf.',
            kind: 'number',
            unit: 'hours',
            min: 1,
            max: 720,
            step: 1,
            integer: true,
          },
          {
            key: 'default_turnaround_days',
            label: 'Default time to ship',
            help: 'Days a vendor has to ship, from confirming, for items with no "days to make it" of their own: fabric, accessories and auto-confirmed orders. Late penalties count from this deadline, and the shop adds it to delivery estimates.',
            kind: 'number',
            unit: 'days',
            min: 1,
            max: 60,
            step: 1,
            integer: true,
          },
          {
            key: 'return_window_days',
            label: 'Return window',
            help: 'Days after delivery in which a customer can still open a return.',
            kind: 'number',
            unit: 'days',
            min: 0,
            max: 90,
            step: 1,
            integer: true,
          },
          {
            key: 'return_auto_approve_days',
            label: 'Approve unanswered returns after',
            help: 'A return request the vendor has not approved or rejected after this many days is approved automatically, and both sides are told. 0 never approves automatically.',
            kind: 'number',
            unit: 'days',
            min: 0,
            max: 30,
            step: 1,
            integer: true,
          },
          {
            key: 'return_send_back_cap',
            label: 'Most refunded for sending a return back',
            help: 'When the store sent the wrong item, or it arrived damaged or not as described, the customer gets back the parcel delivery and what they paid to send it back, up to this amount. The store pays. 0 refunds only the parcel delivery.',
            ...NAIRA,
            max: 100000,
            integer: true,
          },
        ],
      },
      {
        id: 'bespoke-quotes',
        title: 'Bespoke quotes',
        description:
          'Limits on the quote-request flow between customers and tailors.',
        fields: [
          {
            key: 'max_quote_vendors_per_design',
            label: 'Vendors per design',
            help: 'How many tailors can hold an active quote request on one design at a time. Expired or declined quotes free their slot.',
            kind: 'number',
            unit: 'units',
            min: 1,
            max: 20,
            step: 1,
            integer: true,
          },
        ],
      },
      {
        id: 'delivery-estimate',
        title: 'Delivery estimate',
        description:
          'The courier-transit buffer behind the product page’s “Estimated delivery” date range — added on top of each garment’s making time. Display-only.',
        fields: [
          {
            key: 'delivery_transit_min_days',
            label: 'Transit, optimistic',
            help: 'Fastest courier transit you’re comfortable promising.',
            kind: 'number',
            unit: 'days',
            min: 0,
            max: 30,
            step: 1,
            integer: true,
          },
          {
            key: 'delivery_transit_max_days',
            label: 'Transit, conservative',
            help: 'Slow end of the range — keep it honest; the estimate is what customers hold you to.',
            kind: 'number',
            unit: 'days',
            min: 0,
            max: 30,
            step: 1,
            integer: true,
          },
        ],
      },
      {
        id: 'late-penalties',
        title: 'Late delivery penalties',
        description:
          'A vendor past their promised date loses a share of the order’s earnings, accruing daily up to a cap.',
        fields: [
          {
            key: 'late_penalty_percent_per_day',
            label: 'Penalty per day late',
            help: 'Deducted from the vendor’s earnings for each day past the promised date.',
            ...PERCENT,
          },
          {
            key: 'late_penalty_max_percent',
            label: 'Maximum penalty',
            help: 'The ceiling the daily penalty accrues to, however late the delivery runs.',
            ...PERCENT,
          },
        ],
      },
      {
        id: 'abandoned-orders',
        title: 'Abandoned orders',
        description:
          'A confirmed order the vendor never ships is cancelled on their behalf once it is this far past the promised date: the customer is refunded in full, the vendor’s earnings reversed and the stock returned.',
        fields: [
          {
            key: 'abandon_after_days',
            label: 'Cancel after',
            help: 'Days past the promised date before an unshipped order is cancelled for the customer. 0 never cancels; the late penalty then just stops at its cap.',
            kind: 'number',
            unit: 'days',
            min: 0,
            max: 90,
            step: 1,
            integer: true,
          },
        ],
      },
    ],
  },
  {
    label: 'Catalogue',
    slug: 'inventory',
    description:
      'How vendors are verified, how new listings reach the shop, stock thresholds, and the rules an uploaded product photo must meet.',
    sections: [
      {
        id: 'listing-review',
        title: 'Listing review',
        description:
          'Every listing is reviewed. This decides whether shoppers can see it before the review is done.',
        fields: [
          {
            key: 'listing_review_mode',
            label: 'New listings',
            help: 'Review first: a listing stays out of the shop until approved. Live first: it shows as soon as it is published and waits in the review queue; rejecting it takes it down. Rejected listings are hidden either way.',
            kind: 'select',
            options: [
              { value: 'review_first', label: 'Review first' },
              { value: 'live_first', label: 'Live first' },
            ],
          },
        ],
      },
      {
        id: 'vendor-verification',
        title: 'Vendor verification',
        description:
          'How a new vendor proves who they are before they can sell. Use manual only while QoreID is unavailable.',
        fields: [
          {
            key: 'vendor_verification_mode',
            label: 'Verify vendors with',
            help: 'QoreID: the vendor runs the identity checks, then your team decides. Manual: the vendor gives their CAC number and links a payout account their bank has confirmed, and your team checks each one by hand.',
            kind: 'select',
            options: [
              { value: 'qoreid', label: 'QoreID' },
              { value: 'manual', label: 'Manual' },
            ],
          },
          {
            key: 'manual_verification_grace_days',
            label: 'Time to finish full checks',
            help: 'Once you switch back to QoreID, vendors approved by hand have this many days to finish the identity checks. They keep selling until then; after it, their products are hidden until they finish and are approved again.',
            kind: 'number',
            unit: 'days',
            min: 1,
            max: 180,
            step: 1,
            integer: true,
          },
        ],
      },
      {
        id: 'product-images',
        title: 'Product photos',
        description:
          'Checked when a vendor uploads. A rejected upload blocks them mid-flow, so these are here to be relaxed quickly if they catch legitimate photos.',
        fields: [
          {
            key: 'product_image_min_short_edge',
            label: 'Minimum photo size',
            help: 'Shortest side of a product photo, in pixels. Anything smaller looks soft on a product page. Set to 0 to turn the check off entirely. Does not apply to logos or AI reference images.',
            kind: 'number',
            unit: 'pixels',
            min: 0,
            step: 100,
            integer: true,
          },
          {
            key: 'product_image_max_mb',
            label: 'Maximum file size',
            help: 'Largest image a vendor can upload. A hard ceiling above this still applies to protect server memory.',
            kind: 'number',
            unit: 'megabytes',
            min: 1,
            step: 1,
            integer: true,
          },
        ],
      },
      {
        id: 'availability-thresholds',
        title: 'Availability thresholds',
        description:
          'A variant at or under the unit threshold, or a fabric under the yard threshold, is flagged low stock.',
        fields: [
          {
            key: 'low_stock_threshold',
            label: 'Low stock threshold',
            help: 'A variant with this many units left or fewer is flagged low stock.',
            kind: 'number',
            unit: 'units',
            min: 0,
            step: 1,
            integer: true,
          },
          {
            key: 'low_fabric_yards',
            label: 'Low fabric threshold',
            help: 'Yards of fabric left before the flag. Leave at 0 to fall back to twice the fabric’s own minimum cut.',
            kind: 'number',
            unit: 'yards',
            min: 0,
            step: 0.5,
          },
        ],
      },
    ],
  },
  {
    label: 'AI & tokens',
    slug: 'ai-and-tokens',
    description:
      'What a token costs to buy, how many each AI action spends, and how much free AI each person gets.',
    sections: [
      {
        id: 'token-cost-per-action',
        title: 'Token cost per action',
        description:
          'Debited from the customer’s balance each time the action runs. Zero makes the action free.',
        fields: [
          {
            key: 'image_measurement_token_price',
            label: 'Image measurement',
            help: 'Taking measurements from a photo.',
            ...TOKENS,
          },
          {
            key: 'video_measurement_token_price',
            label: 'Video measurement',
            help: 'Taking measurements from a video.',
            ...TOKENS,
          },
          {
            key: 'outfit_generation_token_price',
            label: 'Outfit generation',
            help: 'Generating an outfit from a prompt.',
            ...TOKENS,
          },
          {
            key: 'edit_garment_token_price',
            label: 'Edit garment',
            help: 'Editing a generated garment.',
            ...TOKENS,
          },
          {
            key: 'back_view_token_price',
            label: 'Back view',
            help: 'Turning a design round to see its back. Leave empty to charge the edit price; 0 makes it free.',
            ...TOKENS,
            optional: true,
            placeholder: 'Edit price',
          },
          {
            key: 'run_prediction_token_price',
            label: 'Measurement estimate (no photos)',
            help: 'Charged when a shopper estimates their measurements from height, weight and body shape without photos. The model costs nothing to run; 0 makes it free.',
            ...TOKENS,
          },
          {
            key: 'analyze_reference_token_price',
            label: 'Analyze reference',
            help: 'Analyzing a reference image a customer uploads.',
            ...TOKENS,
          },
          {
            key: 'style_sketch_token_price',
            label: 'Vendor style sketch',
            help: 'Charged to a store each time it draws a custom style (collar, sleeve and so on) as a sketch. 0 makes it free.',
            ...TOKENS,
          },
          {
            key: 'style_sketch_quality',
            label: 'Style sketch quality',
            help: 'How every style sketch is drawn, vendor and platform. Low costs us about ₦9 and takes about 11 seconds; medium about ₦80 and 30 seconds, with little visible difference in a line sketch. Server setting uses what is set on the server.',
            kind: 'select',
            options: [
              { value: 'server', label: 'Server setting' },
              { value: 'low', label: 'Low (about ₦9)' },
              { value: 'medium', label: 'Medium (about ₦80)' },
            ],
            nullValue: 'server',
          },
          {
            key: 'ai_ask_token_price',
            label: 'Ask AI',
            help: 'A single question to the assistant.',
            ...TOKENS,
          },
        ],
      },
      {
        id: 'token-rewards',
        title: 'Token rewards',
        description:
          'Free tokens granted at signup and on delivered orders. Zero turns a reward off.',
        fields: [
          {
            key: 'customer_signup_token_reward',
            label: 'Customer signup',
            help: 'Granted to every new customer at registration.',
            ...TOKENS,
          },
          {
            key: 'vendor_signup_token_reward',
            label: 'Vendor approval',
            help: 'Granted once, when a vendor business is first approved — not at raw signup, so throwaway registrations can’t farm tokens.',
            ...TOKENS,
          },
          {
            key: 'order_payment_token_reward',
            label: 'Delivered order',
            help: 'Granted to the customer once an order is delivered and its return window has closed, so a cancelled or refunded order earns nothing. Orders with an open return or dispute wait until it is settled.',
            ...TOKENS,
          },
          {
            key: 'design_order_token_reward',
            label: 'Ordered AI design',
            help: 'Given back when a customer orders a design they spent tokens to make, at the same moment as the delivered order reward and on top of it. Once per design. Designs made without spending tokens earn nothing.',
            ...TOKENS,
          },
        ],
      },
      {
        id: 'ai-limits',
        title: 'Question limits',
        description:
          'How many questions each person or store can ask. Every question costs us money, even when it is free to ask. Zero means no limit.',
        fields: [
          {
            key: 'ai_ask_daily_limit',
            label: 'Shop stylist, per day',
            help: 'Questions one shopper can ask in a day. Starts again at midnight, Lagos time.',
            ...QUESTIONS,
          },
          {
            key: 'assistant_monthly_limit',
            label: 'Vendor assistant, per month',
            help: 'Questions one store can ask in a calendar month, shared by its whole team. Your own staff are not limited.',
            ...QUESTIONS,
          },
        ],
      },
      {
        id: 'ai-access',
        title: 'Access',
        description: 'Who can reach the assistant.',
        fields: [
          {
            key: 'ai_ask_requires_auth',
            label: 'Require sign-in to ask AI',
            help: 'On, only signed-in customers can ask. Off, the assistant answers anonymous visitors too.',
            kind: 'switch',
          },
        ],
      },
    ],
  },
];

/**
 * Draft fallbacks for fields a deployed backend may not return yet (the
 * multi-currency additions). Without these, a missing value reads as an empty
 * required number — a phantom "unsaved change" plus a validation error on a
 * form the administrator never touched. Values mirror the backend schema
 * defaults so the draft shows what the backend will use.
 */
export const FIELD_FALLBACKS: Partial<
  Record<SettingsFieldKey, string | boolean>
> = {
  stripe_enabled: false,
  // null = the server's STYLE_IMAGE_QUALITY.
  style_sketch_quality: 'server',
  bespoke_deposit_percent: '50',
  bespoke_balance_days: '14',
  naira_processor: 'paystack',
  flutterwave_enabled: false,
  flutterwave_payouts_enabled: false,
  split_debt_limit: '50000',
  fx_markup_percent: '2',
  base_currency: 'USD',
  vendor_verification_mode: 'qoreid',
  manual_verification_grace_days: '30',
  // Token rewards — defaults mirror the backend schema (which in turn
  // preserves the amounts registration used to hardcode).
  max_quote_vendors_per_design: '5',
  delivery_transit_min_days: '2',
  delivery_transit_max_days: '5',
  customer_signup_token_reward: '100',
  vendor_signup_token_reward: '250',
  order_payment_token_reward: '0',
  design_order_token_reward: '45',
  ai_ask_daily_limit: '20',
  assistant_monthly_limit: '100',
};

export const SETTINGS_TAB_PARAM = 'tab';

/**
 * The AI tab is the one tab with a field outside its sections — the token price
 * pair — so both the content and the tab's field list have to know it by name.
 */
export const AI_TOKENS_TAB_SLUG = 'ai-and-tokens';

/** The Payments tab carries the split payments switch above its fields. */
export const PAYMENTS_TAB_SLUG = 'payments';

export const DEFAULT_SETTINGS_TAB = SETTINGS_TABS[0];

// Unknown or missing slugs fall back to the first tab rather than rendering an
// empty page.
export const tabFromSlug = (slug?: string | null): SettingsTab =>
  SETTINGS_TABS.find((tab) => tab.slug === slug?.toLowerCase()) ??
  DEFAULT_SETTINGS_TAB;

export const slugForTab = (label: string): string =>
  SETTINGS_TABS.find((tab) => tab.label === label)?.slug ??
  DEFAULT_SETTINGS_TAB.slug;

/**
 * The USD token price sits outside the section catalogue because it is half of
 * a pair: an administrator sets USD, and the backend derives NGN from it. The
 * AI & tokens tab renders the pair as its own card. It is still a field like
 * any other for drafting, validation and diffing.
 */
export const TOKEN_PRICE_USD_FIELD: SettingsFieldSpec = {
  key: TOKEN_PRICE_USD_KEY,
  label: 'Token price',
  help: 'What one token costs in USD. The naira price is converted from this.',
  kind: 'number',
  unit: 'usd',
  min: 0,
  step: 0.01,
};

/** Every field in the catalogue, flattened — used for drafts and validation. */
export const ALL_SETTINGS_FIELDS: SettingsFieldSpec[] = [
  ...SETTINGS_TABS.flatMap((tab) =>
    tab.sections.flatMap((section) => section.fields)
  ),
  TOKEN_PRICE_USD_FIELD,
];

/**
 * The fields a tab is responsible for.
 *
 * Each tab saves its own fields, so this is what scopes the diff, the
 * validation and the payload for one Save. Every field belongs to exactly one
 * tab, which is what lets the per-tab counts be summed into a total.
 */
export const fieldKeysForTab = (tab: SettingsTab): SettingsFieldKey[] => {
  const keys = tab.sections.flatMap((section) =>
    section.fields.map((field) => field.key)
  );
  return tab.slug === AI_TOKENS_TAB_SLUG
    ? [...keys, TOKEN_PRICE_USD_KEY]
    : keys;
};
