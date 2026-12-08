// Orders API Service — RTK Query (Reconciled with Qlozet Backend)
// Only 4 real endpoints exist: getVendorOrders, fulfillOrder, cancelOrder, getOrdersChart.

import { baseAPI } from '@/redux/api/base-api';
import type { FitFeedback, MeasurementCheck } from '@/lib/garment-check';
import type { LatePreview } from '@/pattern/orders/lib/late-preview';
import type { OrderAgreementRecord } from '@/pattern/orders/molecules/order-agreement-card';

// ──────────────── Enums ────────────────

export type OrderStatus =
  | 'pending'
  | 'in_review'
  | 'processing'
  | 'in_transit'
  | 'completed'
  | 'cancelled'
  | 'returned';

export type ShipmentStatus =
  | 'pending'
  | 'ready_to_ship'
  | 'shipped'
  | 'in_transit'
  | 'delivered'
  | 'failed';

export type OrderType = 'standard' | 'bespoke';

// ──────────────── Sub-Schemas ────────────────

export interface VariantSelection {
  variant_id: string;
  color?: string;
  /** Colour hex snapshot (for the swatch). */
  hex?: string;
  size?: string;
  price: number;
  quantity: number;
  total_amount: number;
}

export interface FabricSelection {
  fabric_id: string;
  yardage: number;
  yards?: number;
  price: number;
  quantity: number;
  total_amount: number;
}

export interface StyleSelection {
  style_id: string;
  price: number;
  quantity: number;
  total_amount: number;
}

export interface AccessorySelection {
  accessory_id: string;
  variant_id: string;
  /** Snapshots stored on the order item for display. */
  name?: string;
  color?: string;
  hex?: string;
  price: number;
  quantity: number;
  total_amount: number;
}

export interface AddonSelection {
  addon_id: string;
  variant_id: string;
  quantity: number;
  price: number;
  total_amount: number;
}

// ──────────────── Order Item ────────────────

/** Image sub-document from the product schema */
export interface ProductImage {
  public_id: string;
  url: string;
  width?: number;
  height?: number;
}

/** Embedded style sub-doc on a clothing product */
export interface ClothingStyleDoc {
  _id: string;
  name?: string;
  style_code?: string;
  type?: string;
  price?: number;
  images?: ProductImage[];
}

/** Embedded fabric sub-doc on a clothing product */
export interface ClothingFabricDoc {
  _id: string;
  name?: string;
  price_per_yard?: number;
  min_cut?: number;
  colors?: { name?: string; hex?: string }[];
  images?: ProductImage[];
}

/** Embedded accessory sub-doc on a clothing product */
export interface ClothingAccessoryDoc {
  _id: string;
  name?: string;
  price?: number;
  images?: ProductImage[];
  variants?: {
    _id?: string;
    name?: string;
    price?: number;
    images?: ProductImage[];
  }[];
}

/** Embedded add-on sub-doc on a clothing product */
export interface ClothingAddonDoc {
  _id: string;
  name?: string;
  display_type?: 'colour' | 'picture';
  variants?: {
    _id?: string;
    name?: string;
    price?: number;
    color_hex?: string;
    image_url?: string;
  }[];
}

/** Embedded colour-variant sub-doc on a clothing product */
export interface ClothingColorVariantDoc {
  _id: string;
  name?: string;
  color_name?: string;
  hex?: string;
  hex_code?: string;
  images?: ProductImage[];
  variants?: {
    _id?: string;
    size?: string;
    price?: number;
    images?: ProductImage[];
  }[];
}

/** Populated fabric product applied to a custom outfit (cross-vendor) */
export interface AppliedFabricRef {
  _id: string;
  base_price?: number;
  fabric?: { name?: string; images?: ProductImage[] };
  business?:
    | string
    | { _id: string; business_name?: string; business_logo_url?: string };
}

/** Populated product with kind-specific sub-documents */
export interface PopulatedProduct {
  _id: string;
  name?: string;
  images?: (string | ProductImage)[];
  base_price?: number;
  kind?: 'clothing' | 'fabric' | 'accessory';
  clothing?: {
    name: string;
    description?: string;
    type?: string;
    images?: ProductImage[];
    // Sub-arrays populated for the vendor order view so selections can be
    // resolved to a name + image by their id.
    styles?: ClothingStyleDoc[];
    fabrics?: ClothingFabricDoc[];
    accessories?: ClothingAccessoryDoc[];
    addons?: ClothingAddonDoc[];
    color_variants?: ClothingColorVariantDoc[];
  };
  fabric?: {
    name: string;
    images?: ProductImage[];
  };
  accessory?: {
    name: string;
    images?: ProductImage[];
  };
}

export interface OrderItem {
  /** Order-item id — target for per-item rejection. Absent on pre-migration orders. */
  _id?: string;
  /** Populated product (has name, images, base_price, kind + sub-docs) or ObjectId string */
  product: PopulatedProduct | string;
  /** The vendor's business ID */
  business: string;
  /** True when this single item was declined by the vendor. */
  rejected?: boolean;
  rejected_at?: string;
  rejection_reason?: string;
  color_variant_selections?: VariantSelection[];
  fabric_selections?: FabricSelection[];
  style_selections?: StyleSelection[];
  accessory_selections?: AccessorySelection[];
  addon_selections?: AddonSelection[];
  /** Cross-vendor fabric applied to a custom outfit — id or populated ref. */
  applied_fabric?: string | AppliedFabricRef;
  applied_fabric_yards?: number;
  note?: string;
  total_price?: number;
  /** Frozen itemized pricing snapshot at order time. `final` === total_price. */
  pricing?: {
    base: number;
    styles_total: number;
    fabric_total: number;
    variant_total: number;
    accessories_total: number;
    addons_total: number;
    /**
     * Customer-supplied external ("use my own fabric") fabric charge. This is the
     * fabric vendor's revenue — billed to the customer and added to the order
     * total, but deliberately NOT part of `final`/`total_price` (which drives the
     * tailor's earnings). Shown on the tailor's item breakdown for transparency.
     */
    external_fabric?: number;
    before_discount: number;
    discount: number;
    final: number;
  };
  /**
   * How the line's measurement snapshot covers its garment: needed points
   * that are only rough, extras worth asking for. Null when not made to fit
   * or the garment isn't known.
   */
  measurement_check?: MeasurementCheck | null;
}

// ──────────────── Shipment Types ────────────────

export type ShipmentType = 'vendor_to_customer' | 'fabric_transfer';

// Populated business reference on shipments
export interface ShipmentBusinessRef {
  _id: string;
  business_name: string;
  business_logo_url?: string;
  // Present on a fabric transfer's destination_business (the tailor) so the
  // fabric vendor has a ship-to address. Only populated for that field.
  business_phone_number?: string;
  business_address?: string;
  validated_address?: string;
  address_line_2?: string;
  state?: string;
  city?: string;
}

// Populated fabric product reference on shipments
export interface ShipmentFabricProductRef {
  _id: string;
  fabric?: { name?: string; images?: Array<string | { url?: string }> };
  base_price?: number;
}

// ──────────────── Vendor Shipment ────────────────

export interface VendorShipment {
  _id: string;
  /** Can be a plain ID string or a populated business object */
  business: string | ShipmentBusinessRef;
  /** For fabric transfers: the receiving tailor's business */
  destination_business?: string | ShipmentBusinessRef;
  /** Type of shipment */
  shipment_type?: ShipmentType;
  /** For fabric transfers: the fabric product */
  fabric_product?: string | ShipmentFabricProductRef;
  /** For fabric transfers: how many yards */
  fabric_yards?: number;
  request_token?: string;
  service_code?: string;
  courier_id?: string;
  courier_name?: string;
  shipping_fee: number;
  shipment_id?: string;
  tracking_number?: string;
  label_url?: string;
  status: ShipmentStatus;
  confirmed?: boolean;
  confirmed_at?: string;
  rejected?: boolean;
  rejected_at?: string;
  rejection_reason?: string;
  fulfillment_deadline?: string;
  /** Set while this shipment waits for confirmation: when it cancels itself. */
  confirm_by?: string;
  /** Set once confirmed and until shipped: ship-by date and lateness costs. */
  late_preview?: LatePreview;
  late_penalty_applied?: boolean;
  late_penalty_amount?: number;
  late_penalty_days?: number;
  rate_fetched_at?: string;
  shipped_at?: string;
  delivered_at?: string;
  /** The day (YYYY-MM-DD, Lagos) the courier is booked to collect. */
  pickup_date?: string | null;
  /** Set when the courier didn't collect (or cancelled): rebook from the drawer. */
  pickup_alerted_at?: string | null;
  /** How many times a new courier was booked for this part. */
  rebook_count?: number;
  tracking_url?: string | null;
}

/** Extract the business ID from a shipment's business field (string or populated object) */
function extractBizId(
  biz: string | ShipmentBusinessRef | undefined
): string | undefined {
  if (!biz) return undefined;
  return typeof biz === 'string' ? biz : biz._id;
}

/** Extract the business name from a populated shipment field, with fallback */
export function extractBizName(
  biz: string | ShipmentBusinessRef | undefined
): string {
  if (!biz) return 'Vendor';
  return typeof biz === 'string' ? 'Vendor' : biz.business_name || 'Vendor';
}

/** Extract fabric product name from populated field */
export function extractFabricName(
  fp: string | ShipmentFabricProductRef | undefined
): string {
  if (!fp || typeof fp === 'string') return 'Fabric';
  return fp.fabric?.name || 'Fabric';
}

// ──────────────── Order ────────────────

export interface Order {
  _id: string;
  reference: string;
  /**
   * When this store's unconfirmed part of the order is cancelled and the
   * customer refunded. Worked out by the backend from the admin setting;
   * null once confirmed or when auto-cancel is off.
   */
  confirm_by?: string | null;
  /**
   * This store's ship-by date and what lateness would cost, from the same
   * rules as the penalty job. Null when nothing of theirs is waiting to ship.
   */
  late_preview?: LatePreview | null;
  /** Bespoke: the order agreement frozen when the customer paid the deposit. */
  agreement?: OrderAgreementRecord | null;
  customer: {
    _id: string;
    email: string;
    username?: string;
    firstName?: string;
    lastName?: string;
  };
  items: OrderItem[];
  /**
   * Shipping address as returned by GET /orders/vendor. The street line is
   * `address`, not `street`, and the phone is `phone_number` — the legacy
   * `street` / `phone` / `zip_code` names are kept as optional fallbacks only.
   */
  address: {
    full_name?: string;
    /** Street line, e.g. "2GR3+99Q, Gimbiya St, Garki, Abuja 900103". */
    address?: string;
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
    phone_number?: string;
    label?: string;
    /** @deprecated legacy names — the API returns the fields above. */
    street?: string;
    zip_code?: string;
    phone?: string;
    [key: string]: unknown;
  };
  subtotal: number;
  shipping_fee: number;
  total: number;
  status: OrderStatus;
  type?: OrderType;
  bespoke_design?: string;
  bespoke_quote?: string;
  shipments: VendorShipment[];
  /**
   * Set by the backend when this vendor is on the order ONLY as the SOURCE of a
   * fabric transfer (a cross-vendor "use my own fabric" order). The order is
   * then trimmed to just that transfer — no customer, items, totals, design or
   * earnings — so the drawer/list render a scoped fabric-transfer view instead
   * of the full order. See scopeOrderForVendor on the backend.
   */
  vendor_role?: 'fabric_transfer';
  /**
   * On a scoped fabric-transfer order: the fabric vendor's gross revenue for the
   * order (the customer's "use my own fabric" charge), the platform commission
   * taken from it, and their net earnings. Released to their wallet once the
   * transfer is delivered. `payout_status` reflects THEIR earning here (not the
   * tailor's order-level payout).
   */
  fabric_value?: number;
  fabric_commission?: number;
  fabric_net?: number;
  /**
   * The requesting vendor's own money breakdown for THIS order (their items'
   * subtotal, platform commission, net). Prefer this over vendor_earnings, which
   * is order-wide and on a "use my own fabric" order also folds in the fabric
   * vendor's net.
   */
  vendor_breakdown?: {
    subtotal: number;
    commission: number;
    net: number;
  };
  vendor_earnings?: number;
  platform_commission?: number;
  payout_eligible_at?: string;
  payout_status?: 'pending' | 'eligible' | 'paid';
  /** How a delivered made-to-fit piece fit, from the customer. */
  fit_feedback?: FitFeedback | null;
  customer_body_profile?: {
    body_type: string;
    confidence: string;
    measurements: Record<string, number>;
    unit: string;
    fit_preferences: string[];
  };
  createdAt: string;
  updatedAt: string;
}

// ──────────────── Paginated Response ────────────────

export interface PaginatedOrdersResponse {
  data: Order[];
  total_items: number;
  total_pages: number;
  current_page: number;
  has_next_page: boolean;
  has_previous_page: boolean;
  page_size: number;
}

// ──────────────── Vendor-Specific Helpers ────────────────
// GET /orders/vendor returns the entire order, including items and shipments
// from other vendors. The frontend must filter locally.

/** Filter order items to only show this vendor's products */
export function getVendorItems(order: Order, businessId: string): OrderItem[] {
  // order.items is absent on a scoped fabric-transfer order (see vendor_role).
  return (order.items ?? []).filter((item) => {
    const itemBiz =
      typeof item.business === 'string'
        ? item.business
        : (item.business as { _id?: string })?._id;
    return itemBiz === businessId;
  });
}

/** Get this vendor's shipment from the order */
export function getVendorShipment(
  order: Order,
  businessId: string
): VendorShipment | undefined {
  return order.shipments?.find((s) => {
    const shipBiz = extractBizId(s.business);
    return shipBiz === businessId;
  });
}

/** Goods total for one order item: the backend's item.total_price (base product
 *  price + every selection, shipping excluded), with a selection-sum fallback
 *  when total_price is missing. The fallback omits base_price so it can
 *  understate — it's a last resort, not the primary path. */
function getItemGoodsTotal(item: OrderItem): number {
  if (typeof item.total_price === 'number') return item.total_price;
  let itemTotal = 0;
  item.color_variant_selections?.forEach((v) => (itemTotal += v.total_amount));
  item.fabric_selections?.forEach((f) => (itemTotal += f.total_amount));
  item.style_selections?.forEach((s) => (itemTotal += s.total_amount));
  item.accessory_selections?.forEach((a) => (itemTotal += a.total_amount));
  item.addon_selections?.forEach((ad) => (itemTotal += ad.total_amount));
  return itemTotal;
}

/** Calculate the vendor-specific goods subtotal (this vendor's items only). */
export function getVendorSubtotal(order: Order, businessId: string): number {
  return getVendorItems(order, businessId).reduce(
    (sum, item) => sum + getItemGoodsTotal(item),
    0
  );
}

/** Goods subtotal across ALL vendors' items on the order — used to allocate an
 *  order-wide figure (e.g. order.vendor_earnings) to a single vendor's share. */
export function getOrderGoodsSubtotal(order: Order): number {
  return (order.items ?? []).reduce(
    (sum, item) => sum + getItemGoodsTotal(item),
    0
  );
}

/** Get fabric transfer shipments where this vendor is the SENDER (fabric vendor) */
export function getFabricTransferShipments(
  order: Order,
  businessId: string
): VendorShipment[] {
  return (order.shipments ?? []).filter(
    (s) =>
      s.shipment_type === 'fabric_transfer' &&
      extractBizId(s.business) === businessId
  );
}

/** Get pending incoming fabric transfers where this vendor is the RECEIVER (tailor) */
export function getPendingIncomingFabricTransfers(
  order: Order,
  businessId: string
): VendorShipment[] {
  return (order.shipments ?? []).filter(
    (s) =>
      s.shipment_type === 'fabric_transfer' &&
      extractBizId(s.destination_business) === businessId &&
      s.status !== 'delivered'
  );
}

/** Get ALL incoming fabric transfers (any status) where this vendor is the RECEIVER */
export function getIncomingFabricTransfers(
  order: Order,
  businessId: string
): VendorShipment[] {
  return (order.shipments ?? []).filter(
    (s) =>
      s.shipment_type === 'fabric_transfer' &&
      extractBizId(s.destination_business) === businessId
  );
}

/**
 * One of this vendor's most-ordered products, from GET /orders/dashboard.
 *
 * `name` is resolved server-side from the product's kind subdocument
 * (clothing/accessory/fabric) — a product carries no top-level name — and is
 * null when the product carries none under its kind either.
 */
export interface MostPurchasedProduct {
  product_id: string;
  totalOrdered: number;
  name?: string | null;
}

/**
 * GET /orders/dashboard.
 *
 * snake_case throughout, like the rest of this backend. Every key below is one
 * the endpoint actually sends — `total_sales` and `recent_activity` used to be
 * declared here and never arrived, which is how a card reading them renders a
 * permanent zero with nothing to explain it.
 */
export interface DashboardMetricsResponse {
  message?: string;
  data: {
    total_orders: number;
    orders_delivered: number;
    orders_in_transit: number;
    /** Naira paid on this vendor's orders, before refunds and commission. */
    gross_sales: number;
    total_products: number;
    /** Distinct buyers, not orders — five orders from one person is one. */
    total_customers: number;
    /** Top five by quantity ordered, highest first. */
    must_purchase_products?: MostPurchasedProduct[];
  };
}

// ──────────────── API Slice ────────────────

export const ordersApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    // GET /orders/vendor — paginated vendor orders, optionally filtered by status
    getVendorOrders: builder.query<
      PaginatedOrdersResponse,
      { page?: number; size?: number; status?: OrderStatus | 'all' } | void
    >({
      query: (params) => {
        const search = new URLSearchParams();
        if (params) {
          if (params.page) search.set('page', String(params.page));
          if (params.size) search.set('size', String(params.size));
          if (params.status && params.status !== 'all')
            search.set('status', params.status);
        }
        const qs = search.toString();
        return {
          url: qs ? `/orders/vendor?${qs}` : '/orders/vendor',
          method: 'GET',
        };
      },
      providesTags: ['Orders'],
      transformResponse: (res: any) => res?.data ?? res,
    }),

    // POST /orders/:reference/preship — submit finished-piece photos for the
    // customer's pre-ship approval (bespoke only).
    submitPreship: builder.mutation<
      { message: string; data: unknown },
      { reference: string; photos: string[]; note?: string }
    >({
      query: ({ reference, ...body }) => ({
        url: `/orders/${reference}/preship`,
        method: 'POST',
        body,
      }),
    }),

    // POST /orders/:reference/fulfill — create Shipbubble shipping label
    fulfillOrder: builder.mutation<
      { message: string; data: unknown },
      {
        reference: string;
        courier_id?: string;
        service_code?: string;
      }
    >({
      query: ({ reference, ...body }) => ({
        url: `/orders/${reference}/fulfill`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Orders'],
    }),

    // PATCH /orders/cancel/:reference — cancel order and refund customer
    cancelOrder: builder.mutation<{ data: Order }, string>({
      query: (reference) => ({
        url: `/orders/cancel/${reference}`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Orders'],
    }),

    // POST /orders/:reference/confirm — vendor confirms their portion
    confirmOrder: builder.mutation<
      { message: string; data: unknown },
      { reference: string }
    >({
      query: ({ reference }) => ({
        url: `/orders/${reference}/confirm`,
        method: 'POST',
      }),
      invalidatesTags: ['Orders'],
    }),

    // POST /orders/:reference/handover — mark a reservation fabric CLAIM as
    // handed over. Claim orders carry no shipment (the guest collects their
    // yards), so this replaces confirm+fulfill for them and schedules the
    // vendor's earnings release.
    handoverClaim: builder.mutation<
      { message: string; data: unknown },
      { reference: string }
    >({
      query: ({ reference }) => ({
        url: `/orders/${reference}/handover`,
        method: 'POST',
      }),
      invalidatesTags: ['Orders'],
    }),

    // PATCH /orders/:reference/reject — vendor rejects their portion (partial refund)
    rejectOrder: builder.mutation<
      { message: string; data: unknown },
      { reference: string; reason?: string }
    >({
      query: ({ reference, ...body }) => ({
        url: `/orders/${reference}/reject`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Orders'],
    }),

    // PATCH /orders/:reference/items/:itemId/reject — reject a single item
    rejectOrderItem: builder.mutation<
      { message: string; data: unknown },
      { reference: string; itemId: string; reason?: string }
    >({
      query: ({ reference, itemId, ...body }) => ({
        url: `/orders/${reference}/items/${itemId}/reject`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Orders'],
    }),

    // GET /orders/chart?range= — dashboard summary + all charts over one
    // window (7d | 30d | 12w | 12m). RTK caches per range, so switching back
    // is instant.
    getOrdersChart: builder.query<{ data: any }, { range?: string } | void>({
      query: (params) => ({
        url: `/orders/chart${params?.range ? `?range=${encodeURIComponent(params.range)}` : ''}`,
        method: 'GET',
      }),
      providesTags: ['OrderStats'],
    }),

    // NOTE: getEarningsChart lives in business.api-slice.ts — it is a
    // /business/* endpoint. Declaring it here too made both slices inject the
    // same endpoint name into baseAPI, which RTK Query warns about at runtime.

    // GET /orders/dashboard — top metric cards data
    getVendorDashboardMetrics: builder.query<DashboardMetricsResponse, void>({
      query: () => ({ url: '/orders/dashboard', method: 'GET' }),
      providesTags: ['OrderStats'],
    }),

    // GET /orders/vendor/:reference — ONE order in the exact list-row shape
    // (same populates + vendor scoping), so the order drawer can open from
    // surfaces outside the orders list (e.g. a customer's order history).
    getVendorOrder: builder.query<Order | null, string>({
      query: (reference) => ({
        url: `/orders/vendor/${encodeURIComponent(reference)}`,
        method: 'GET',
      }),
      transformResponse: (res: any): Order | null => {
        let cur: any = res;
        for (let i = 0; i < 3; i++) {
          if (
            cur &&
            typeof cur === 'object' &&
            'data' in cur &&
            !('_id' in cur)
          ) {
            cur = cur.data;
          } else break;
        }
        return cur && typeof cur === 'object' && '_id' in cur
          ? (cur as Order)
          : null;
      },
    }),

    // GET /orders/:reference/measurements — the customer's measurement set for
    // THIS order. Returns the order-time snapshot when present (snapshot: true,
    // name = the chosen set, e.g. "For Tolu"); legacy orders without a snapshot
    // fall back to the customer's live active set.
    getOrderMeasurements: builder.query<OrderMeasurements | null, string>({
      query: (reference) => ({
        url: `/orders/${reference}/measurements`,
        method: 'GET',
      }),
      providesTags: (_r, _e, reference) => [
        { type: 'Order' as const, id: `measurements-${reference}` },
      ],
      transformResponse: (res: any) => {
        // Envelope walk: interceptor wraps the service's { data } again.
        let cur = res;
        for (let i = 0; i < 3; i++) {
          if (
            cur &&
            typeof cur === 'object' &&
            'data' in cur &&
            !('measurements' in cur)
          ) {
            cur = cur.data;
          } else break;
        }
        return cur && typeof cur === 'object' && 'measurements' in cur
          ? (cur as OrderMeasurements)
          : null;
      },
    }),

    // POST /orders/:reference/measurements/questions — ask the customer
    // about the measurements before cutting. The customer is notified and
    // can correct this order's copy.
    askMeasurementQuestion: builder.mutation<
      unknown,
      {
        reference: string;
        item_id?: string | null;
        body_parts: string[];
        message: string;
      }
    >({
      query: ({ reference, ...body }) => ({
        url: `/orders/${reference}/measurements/questions`,
        method: 'POST',
        body,
      }),
      invalidatesTags: (_r, _e, { reference }) => [
        { type: 'Order' as const, id: `measurements-${reference}` },
      ],
    }),
  }),
});

/** How and when a set was taken, carried on every snapshot. */
export interface MeasurementProvenance {
  /** Per-measurement { tier, mae_cm, method } from the estimate. */
  tailoring_meta?: Record<
    string,
    { tier?: string; mae_cm?: number | null; method?: string }
  > | null;
  /** manual | estimate | mixed | scan; null for older sets. */
  method?: string | null;
  measured_at?: string | null;
  /** The customer corrected these numbers for this order. */
  updated_by_customer_at?: string | null;
  body_type?: string | null;
  fit_preferences?: string[];
  /** How earlier pieces made to this set fit, as the customer told us. */
  fit_notes?: FitNote[];
}

/** One area an earlier piece was off, kept on the set (backend fit-notes.ts). */
export interface FitNote {
  area: string;
  problem: string;
  /** The garment it was about, when known. */
  garment?: string | null;
  order_reference?: string | null;
  created_at?: string | null;
}

export interface OrderItemMeasurements extends MeasurementProvenance {
  item_id?: string | null;
  product_name?: string | null;
  set_name?: string | null;
  unit?: 'cm' | 'inch';
  snapshot?: boolean;
  measurements: Record<string, number>;
}

/** A question this vendor asked the customer, and the answer. */
export interface MeasurementQuestion {
  _id: string;
  /** The made-to-order line asked about; null = the order's own copy. */
  item_id: string | null;
  body_parts: string[];
  message: string;
  status: 'open' | 'answered';
  asked_at: string;
  answered_at: string | null;
  answer_message: string | null;
  changes: { body_part: string; from: number | null; to: number }[];
}

export interface OrderMeasurements {
  full_name?: string;
  /** Set name — the snapshot's chosen set (e.g. "For Tolu") or the live set. */
  name?: string;
  unit?: 'cm' | 'inch';
  active?: boolean;
  /** true → frozen at order time; absent/false → live profile (legacy order). */
  snapshot?: boolean;
  updatedAt?: string | null;
  measurements: Record<string, number>;
  /** Per-garment snapshots — one order can carry items for different bodies. */
  items?: OrderItemMeasurements[];
  questions?: MeasurementQuestion[];
  tailoring_meta?: MeasurementProvenance['tailoring_meta'];
  method?: string | null;
  measured_at?: string | null;
  updated_by_customer_at?: string | null;
  body_type?: string | null;
  fit_preferences?: string[];
  fit_notes?: FitNote[];
}

export const {
  useGetVendorOrdersQuery,
  useFulfillOrderMutation,
  useSubmitPreshipMutation,
  useCancelOrderMutation,
  useConfirmOrderMutation,
  useHandoverClaimMutation,
  useRejectOrderMutation,
  useRejectOrderItemMutation,
  useGetOrdersChartQuery,
  useGetVendorDashboardMetricsQuery,
  useGetVendorOrderQuery,
  useGetOrderMeasurementsQuery,
  useAskMeasurementQuestionMutation,
  useLazyGetVendorOrderQuery,
} = ordersApiSlice;
