import { baseAPI } from '../../api/base-api';

// Types for products
export interface Product {
  _id?: string;
  name: string;
  description?: string;
  category: string;
  price: number;
  stock: number;
  status: 'active' | 'draft' | 'inactive';
  /** Platform review; a published listing is only live once approved. */
  moderation?: {
    status: 'pending' | 'approved' | 'rejected';
    reason?: string | null;
  };
  images: ProductImageDto[];
  variants?: ProductVariant[];
  customizations?: ProductCustomization[];
  tags?: string[];
  type?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductVariant {
  id?: string;
  size?: string;
  color?: string;
  material?: string;
  additionalPrice: number;
  stock?: number;
}

export interface ProductCustomization {
  id?: string;
  name: string;
  options: string[];
  additionalPrice: number;
}

// Clothing-specific types
export interface TaxonomyDto {
  product_type: string;
  categories: string[];
  attributes: string[];
  audience: string;
}

export interface StyleHotspotDto {
  field_key: string;
  label?: string;
  x: number;
  y: number;
  anchor?: 'center' | 'top-left';
  radius?: number;
  zIndex?: number;
}

export interface ProductImageDto {
  public_id: string;
  url: string;
  width?: number;
  height?: number;
  hotspots?: StyleHotspotDto[];
}

export interface CreateStyleDto {
  name: string;
  style_code: string;
  categories: string[];
  images: ProductImageDto[];
  attributes: string[];
  price: number;
  min_width_cm: number;
  notes?: string;
  type: string;
  /** The style in the listing photos for its part; in the listing price. */
  is_default?: boolean;
}

export interface VariantDto {
  size?: string;
  stock: number;
  price: number;
  sku?: string;
  yard_per_order?: number;
  color?: {
    name: string;
    hex: string;
  };
}

export interface ColorVariantDto {
  name: string;
  hex: string;
  images: ProductImageDto[];
  variants: VariantDto[];
}

export interface AccessoryDto {
  name: string;
  description?: string;
  price: number;
  taxonomy: TaxonomyDto;
  variants: VariantDto[];
  images: ProductImageDto[];
}

export interface FabricDto {
  name: string;
  description?: string;
  product_type: string;
  /** Shown on the fabric card; the shop reads colours from HERE, not metafields. */
  material?: string;
  colors?: { name: string; hex: string }[];
  pattern?: string;
  yard_length: number;
  width: number;
  min_cut: number;
  price_per_yard: number;
  /** 'yard' (default), 'piece' (whole pieces only) or 'both'. */
  sold_by?: 'yard' | 'piece' | 'both';
  /** Yards in one piece, and its price, when sold by the piece. */
  piece_yards?: number;
  piece_price?: number;
  images?: ProductImageDto[];
  variants?: VariantDto[];
}

export interface AddOnVariantDto {
  name: string;
  price: number;
  color_hex?: string;
  image_url?: string;
}

export interface AddOnDto {
  name: string;
  display_type: 'colour' | 'picture';
  variants: AddOnVariantDto[];
}

export interface ClothingDto {
  name: string;
  type: 'customize' | 'non_customize';
  description?: string;
  turnaround_days: number;
  taxonomy: TaxonomyDto;
  status: 'active' | 'draft' | 'archived';
  images?: ProductImageDto[];
  styles?: CreateStyleDto[];
  accessories?: AccessoryDto[];
  color_variants: ColorVariantDto[];
  fabrics?: FabricDto[];
  addons?: AddOnDto[];
  /** Per-product external fabric override: null = inherit from store, true/false = override */
  accepts_external_fabric?: boolean | null;
}

export interface CreateClothingDto {
  product_id?: string;
  _id?: string;
  /** The size guide whose chart shoppers see and whose sizes this product uses. null unlinks. */
  size_guide?: string | null;
  seo?: {
    title?: string;
    keywords?: string[];
  };
  metafields?: Record<string, any>;
  status?: 'active' | 'draft' | 'archived';
  tags?: { name: string; slug: string; type: 'system' | 'custom' }[];
  clothing: ClothingDto;
}

export interface CreateClothingResponse {
  statusCode: number;
  message: string;
  data?: any;
}

// CreateFabricDto — wrapper around FabricDto for POST /products/fabric
export interface CreateFabricRequest {
  product_id?: string;
  seo?: {
    title?: string;
    keywords?: string[];
  };
  metafields?: Record<string, any>;
  status?: 'active' | 'draft' | 'archived';
  fabric: FabricDto;
}

// CreateAccessoryDto — wrapper around AccessoryDto for POST /products/accessory
export interface CreateAccessoryRequest {
  product_id?: string;
  seo?: {
    title?: string;
    keywords?: string[];
  };
  metafields?: Record<string, any>;
  status?: 'active' | 'draft' | 'archived';
  tags?: { name: string; slug: string; type: 'system' | 'custom' }[];
  accessory: AccessoryDto;
}

export interface Category {
  _id: string;
  name: string;
  description?: string;
  parentId?: string;
  status: 'active' | 'inactive';
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProductRequest {
  name: string;
  description?: string;
  category: string;
  price: number;
  stock: number;
  status: 'active' | 'draft' | 'inactive' | 'scheduled';
  images: ProductImageDto[];
  variants?: Omit<ProductVariant, 'id'>[];
  customizations?: Omit<ProductCustomization, 'id'>[];
  tags?: string[];
}

export interface UpdateProductRequest extends Partial<CreateProductRequest> {
  _id: string;
}

export interface ProductsResponse {
  statusCode?: number;
  message?: string;
  error?: any;
  timestamp?: number;
  version?: string;
  path?: string;
  data?: {
    total_items?: number;
    data?: Product[];
    total_pages?: number;
    current_page?: number;
    has_next_page?: boolean;
    has_previous_page?: boolean;
    page_size?: number;
  };
  // Legacy support for other API response formats
  products?: Product[];
  total?: number;
  totalCount?: number;
  page?: number;
  currentPage?: number;
  limit?: number;
  pageSize?: number;
  totalPages?: number;
  success?: boolean;
}

export interface ProductsFilters {
  page?: number;
  size?: number; // API uses 'size' instead of 'limit'
  search?: string;
  kind?: 'clothing' | 'accessory' | 'fabric'; // API uses 'kind' instead of 'category'
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'name' | 'price' | 'createdAt' | 'stock' | 'category';
  order?: 'asc' | 'desc'; // API uses 'order' instead of 'sortOrder'
}

// API slice
export interface CatalogueCounts {
  total: number;
  active: number;
  draft: number;
  archived: number;
  scheduled: number;
}

export interface SalesByTypeRow {
  name: string;
  revenue: number;
  orders: number;
}

export interface SalesByTypeResponse {
  // The API's global interceptor wraps every service envelope, so the rows
  // sit one level in rather than at the top.
  data: {
    rows: SalesByTypeRow[];
    meta: {
      kind: string;
      days: number;
      from: string;
      to: string;
      total_revenue: number;
      total_orders: number;
    };
  };
}

export const productsApiSlice = baseAPI.injectEndpoints({
  endpoints: (builder) => ({
    // Get all products with filters
    getProducts: builder.query<ProductsResponse, ProductsFilters>({
      query: (filters = {}) => {
        const searchParams = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== '') {
            searchParams.append(key, String(value));
          }
        });
        return {
          url: `/products?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      providesTags: ['Products'],
    }),

    // Get single product by ID
    // The store's own listing, live or not. /products/:id is the shop view
    // and 404s drafts and listings in review, which left the edit forms
    // (fabric, accessory, clothing) and the product page empty.
    getProduct: builder.query<Product, string>({
      query: (id) => ({
        url: `/products/${id}/manage`,
        method: 'GET',
      }),
      providesTags: ['Product', 'Products'],
    }),

    // Create new product
    createProduct: builder.mutation<Product, CreateProductRequest>({
      query: (productData) => ({
        url: '/products',
        method: 'POST',
        body: productData,
      }),
      invalidatesTags: ['Products'],
    }),

    // Update existing product
    updateProduct: builder.mutation<Product, UpdateProductRequest>({
      query: ({ _id, ...productData }) => ({
        url: `/products/${_id}`,
        method: 'PUT',
        body: productData,
      }),
      invalidatesTags: ['Product', 'Products'],
    }),

    // Delete product
    deleteProduct: builder.mutation<
      { success: boolean; message: string },
      string
    >({
      query: (id) => ({
        url: `/products/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product', 'Products'],
    }),

    // Get categories
    getCategories: builder.query<Category[], void>({
      query: () => ({
        url: '/categories',
        method: 'GET',
      }),
      providesTags: ['Category'],
    }),

    // Upload product images
    uploadProductImages: builder.mutation<{ urls: string[] }, FormData>({
      query: (formData) => ({
        url: '/upload/products',
        method: 'POST',
        body: formData,
      }),
    }),

    // Bulk update product status
    bulkUpdateProductStatus: builder.mutation<
      { success: boolean; updatedCount: number },
      { productIds: string[]; status: 'active' | 'draft' | 'inactive' }
    >({
      query: ({ productIds, status }) => ({
        url: '/products/bulk-status',
        method: 'PATCH',
        body: { productIds, status },
      }),
      invalidatesTags: ['Product'],
    }),

    // Get product analytics/stats
    getProductStats: builder.query<
      {
        totalProducts: number;
        activeProducts: number;
        draftProducts: number;
        inactiveProducts: number;
        lowStockProducts: number;
      },
      void
    >({
      query: () => ({
        url: '/products/stats',
        method: 'GET',
      }),
    }),

    // Get all vendor products (for axios migration)
    getAllVendorProducts: builder.query<any, void>({
      query: () => ({
        url: '/vendor/products/all',
        method: 'GET',
      }),
      providesTags: ['Products'],
    }),

    // Create accessory product (backend: POST /products/accessory)
    createAccessory: builder.mutation<any, any>({
      query: (data) => ({
        url: '/products/accessory',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Products'],
    }),

    // Toggle product status (for axios migration)
    toggleProductStatus: builder.mutation<any, string>({
      query: (productId) => ({
        url: `/vendor/products/${productId}/toggle`,
        method: 'PUT',
      }),
      invalidatesTags: ['Products', 'Product'],
    }),

    // Delete vendor product (for axios migration)
    deleteVendorProduct: builder.mutation<any, string>({
      query: (productId) => ({
        url: `/vendor/products/${productId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Products', 'Product'],
    }),

    // Upload single image (for axios migration)
    uploadSingleImage: builder.mutation<any, FormData>({
      query: (formData) => ({
        url: '/vendor/products/single-image',
        method: 'POST',
        body: formData,
      }),
    }),

    // Schedule product (for axios migration)
    scheduleProduct: builder.mutation<
      any,
      { productId: string; date: string; time: string }
    >({
      query: ({ productId, date, time }) => ({
        url: `/vendor/schedule/products?productId=${productId}&date=${date}&time=${time}`,
        method: 'POST',
      }),
      invalidatesTags: ['Products', 'Product'],
    }),

    // Review item (for axios migration)
    reviewItem: builder.mutation<any, { itemId: string; review: any }>({
      query: ({ itemId, review }) => ({
        url: `/vendor/products/review/${itemId}`,
        method: 'PUT',
        body: review,
      }),
      invalidatesTags: ['Products', 'Product'],
    }),

    // Create clothing product
    createClothing: builder.mutation<CreateClothingResponse, CreateClothingDto>(
      {
        query: (clothingData) => ({
          url: '/products/clothing',
          method: 'POST',
          body: clothingData,
        }),
        invalidatesTags: ['Products'],
      }
    ),

    // ---- Reconciled Qlozet "Products" endpoints ----

    // POST /products/fabric — create a fabric product
    createFabric: builder.mutation<CreateClothingResponse, CreateFabricRequest>(
      {
        query: (fabricData) => ({
          url: '/products/fabric',
          method: 'POST',
          body: fabricData,
        }),
        invalidatesTags: ['Products'],
      }
    ),

    // GET /products/by-vendor — products owned by the current vendor
    getProductsByVendor: builder.query<
      ProductsResponse,
      ProductsFilters | void
    >({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();
        Object.entries(params ?? {}).forEach(([key, value]) => {
          if (value !== undefined && value !== '') {
            searchParams.append(key, String(value));
          }
        });
        const qs = searchParams.toString();
        return {
          url: `/products/by-vendor${qs ? `?${qs}` : ''}`,
          method: 'GET',
        };
      },
      transformResponse: (response: any) => {
        if (response?.data?.data) {
          response.data.data = response.data.data.map((item: any) => {
            const inner = item[item.kind];
            if (inner) {
              let variants: any[] = [];
              if (item.kind === 'clothing' && inner.color_variants) {
                variants = inner.color_variants.flatMap((cv: any) =>
                  (cv.variants || []).map((v: any) => ({
                    _id: v._id,
                    size: v.size,
                    color: cv.name,
                    additionalPrice: v.price || 0,
                    stock: v.stock || 0,
                  }))
                );
              } else if (inner.variants) {
                variants = inner.variants.map((v: any) => ({
                  _id: v._id,
                  size: v.size,
                  color: v.color?.name,
                  additionalPrice: v.price || 0,
                  stock: v.stock || 0,
                }));
              }

              const stock = variants.reduce(
                (acc, v) => acc + (v.stock || 0),
                0
              );

              return {
                ...item,
                name: inner.name || '',
                description: inner.description || '',
                price: item.base_price || item.metafields?.base_price || 0,
                stock: stock,
                status: item.status,
                category: inner.taxonomy?.categories?.[0] || '',
                tags: inner.taxonomy?.attributes || [],
                images:
                  inner.images?.map((img: any) => {
                    const url = typeof img === 'string' ? img : img.url;
                    return url ? url.replace(/^http:\/\//i, 'https://') : url;
                  }) || [],
                variants,
              };
            }
            return item;
          });
        }
        return response;
      },
      providesTags: ['Products'],
    }),

    // GET /products/trending/week
    getTrendingProductsThisWeek: builder.query<any, void>({
      query: () => ({ url: '/products/trending/week', method: 'GET' }),
      providesTags: ['Products'],
    }),

    // PATCH /products/{product_id}/status — update product status
    updateProductStatus: builder.mutation<
      any,
      { productId: string; status: 'active' | 'draft' | 'archived' }
    >({
      query: ({ productId, status }) => ({
        url: `/products/${productId}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Product', 'Products'],
    }),

    // POST /products/bulk — activate, archive or delete several at once.
    // Returns which were changed and which were skipped, with the reason.
    bulkProductAction: builder.mutation<
      {
        message: string;
        data: {
          action: BulkProductAction;
          apply: string[];
          skipped: { id: string; name: string; reason: string }[];
        };
      },
      { product_ids: string[]; action: BulkProductAction }
    >({
      query: (body) => ({ url: '/products/bulk', method: 'POST', body }),
      invalidatesTags: ['Product', 'Products'],
    }),

    // PATCH /products/{product_id}/schedule-activation
    scheduleProductActivation: builder.mutation<
      any,
      { productId: string; activation_date: string }
    >({
      query: ({ productId, activation_date }) => ({
        url: `/products/${productId}/schedule-activation`,
        method: 'PATCH',
        body: { activation_date },
      }),
      invalidatesTags: ['Product', 'Products'],
    }),

    // PATCH /products/{product_id}/fabrics/{fabric_id}/stock
    updateFabricStock: builder.mutation<
      any,
      { productId: string; fabricId: string; new_yard_length: number }
    >({
      query: ({ productId, fabricId, new_yard_length }) => ({
        url: `/products/${productId}/fabrics/${fabricId}/stock`,
        method: 'PATCH',
        body: { new_yard_length },
      }),
      invalidatesTags: ['Product', 'Products'],
    }),

    // PATCH /products/{product_id}/accessories/{accessoryId}/variants
    updateAccessoryVariantStock: builder.mutation<
      any,
      {
        productId: string;
        accessoryId: string;
        variant_id: string;
        new_stock: number;
      }
    >({
      query: ({ productId, accessoryId, variant_id, new_stock }) => ({
        url: `/products/${productId}/accessories/${accessoryId}/variants`,
        method: 'PATCH',
        body: { variant_id, new_stock },
      }),
      invalidatesTags: ['Product', 'Products'],
    }),

    // POST /products/{id}/rate — rate a product (1–5 stars)
    rateProduct: builder.mutation<
      any,
      { id: string; value: number; comment?: string }
    >({
      query: ({ id, value, comment }) => ({
        url: `/products/${id}/rate`,
        method: 'POST',
        body: { value, comment },
      }),
      invalidatesTags: ['ProductReviews', 'Product'],
    }),

    // POST /products/{id}/preview-link — a 30-minute token that opens this
    // listing on the shop page, live or not (buying is off on that link).
    createProductPreviewLink: builder.mutation<
      {
        data: {
          token: string;
          expires_at: string;
          live: boolean;
          reason: string | null;
        };
      },
      string
    >({
      query: (id) => ({ url: `/products/${id}/preview-link`, method: 'POST' }),
    }),

    // GET /products/{id}/ratings — rating summary, reviews + items_sold
    getProductRatings: builder.query<any, string>({
      query: (id) => ({ url: `/products/${id}/ratings`, method: 'GET' }),
      providesTags: ['ProductReviews'],
    }),

    // GET /products/ratings/vendor?business_id=... — reviews across all of a
    // vendor's products, with a star-breakdown summary.
    getVendorProductRatings: builder.query<any, { business_id: string }>({
      query: ({ business_id }) => ({
        url: `/products/ratings/vendor?business_id=${business_id}`,
        method: 'GET',
      }),
      providesTags: ['ProductReviews'],
    }),

    // POST /products/{id}/wishlist — toggle product in wishlist
    toggleProductWishlist: builder.mutation<any, string>({
      query: (id) => ({ url: `/products/${id}/wishlist`, method: 'POST' }),
      invalidatesTags: ['ProductLikes'],
    }),

    // GET /products/stats/sales-by-type — the catalogue page donut
    getSalesByProductType: builder.query<
      SalesByTypeResponse,
      { kind: 'clothing' | 'fabric' | 'accessory'; days?: number }
    >({
      query: ({ kind, days }) => {
        const searchParams = new URLSearchParams({ kind });
        if (days) searchParams.append('days', String(days));
        return {
          url: `/products/stats/sales-by-type?${searchParams.toString()}`,
          method: 'GET',
        };
      },
      providesTags: ['Products'],
    }),

    // GET /products/stats/counts — catalogue counts by status
    getCatalogueCounts: builder.query<
      { data: CatalogueCounts },
      { kind: 'clothing' | 'fabric' | 'accessory' }
    >({
      query: ({ kind }) => ({
        url: `/products/stats/counts?kind=${kind}`,
        method: 'GET',
      }),
      providesTags: ['Products'],
    }),
  }),
});

// Export hooks
/** What the Products tables can do to several products at once. */
export type BulkProductAction = 'activate' | 'archive' | 'delete';

export const {
  useGetProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetCategoriesQuery,
  useUploadProductImagesMutation,
  useBulkUpdateProductStatusMutation,
  useGetProductStatsQuery,
  useLazyGetProductsQuery,
  useLazyGetProductQuery,
  useGetAllVendorProductsQuery,
  useCreateAccessoryMutation,
  useToggleProductStatusMutation,
  useDeleteVendorProductMutation,
  useUploadSingleImageMutation,
  useScheduleProductMutation,
  useReviewItemMutation,
  useCreateClothingMutation,
  // Reconciled Qlozet endpoints
  useCreateFabricMutation,
  useGetProductsByVendorQuery,
  useLazyGetProductsByVendorQuery,
  useGetTrendingProductsThisWeekQuery,
  useUpdateProductStatusMutation,
  useBulkProductActionMutation,
  useScheduleProductActivationMutation,
  useUpdateFabricStockMutation,
  useUpdateAccessoryVariantStockMutation,
  useRateProductMutation,
  useCreateProductPreviewLinkMutation,
  useGetProductRatingsQuery,
  useGetVendorProductRatingsQuery,
  useToggleProductWishlistMutation,
  useGetSalesByProductTypeQuery,
  useGetCatalogueCountsQuery,
} = productsApiSlice;
