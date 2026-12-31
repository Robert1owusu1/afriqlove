// productsApiSlice.js
import { PRODUCTS_URL } from "../constant";
import { apiSlice } from "./apslice.js";

export const productsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query({
      // ✅ FIXED: Properly handle query params
      query: (params = {}) => {
        // Build the query string manually for better control
        const queryParams = new URLSearchParams();
        
        if (params.limit) queryParams.append('limit', params.limit);
        if (params.offset) queryParams.append('offset', params.offset);
        if (params.category) queryParams.append('category', params.category);
        if (params.search) queryParams.append('search', params.search);
        if (params.featured !== undefined) queryParams.append('featured', params.featured);
        if (params.minPrice) queryParams.append('minPrice', params.minPrice);
        if (params.maxPrice) queryParams.append('maxPrice', params.maxPrice);
        
        const queryString = queryParams.toString();
        const url = queryString ? `${PRODUCTS_URL}?${queryString}` : PRODUCTS_URL;
        
        
        return url;
      },
      keepUnusedDataFor: 60,
      providesTags: ['Product'],
    }),

    getTrendingProducts: builder.query({
      query: (limit = 5) => `${PRODUCTS_URL}/trending?limit=${limit}`,
      providesTags: ['Product'],
    }),

    getFeaturedProducts: builder.query({
      query: (limit = 6) => `${PRODUCTS_URL}/featured?limit=${limit}`,
      providesTags: ['Product'],
    }),

    getProductsDetails: builder.query({
      query: (productId) => ({
        url: `${PRODUCTS_URL}/${productId}`,
      }),
      keepUnusedDataFor: 60,
      providesTags: (result, error, id) => [{ type: 'Product', id }],
    }),

    getProductReviews: builder.query({
      query: (productId) => `${PRODUCTS_URL}/${productId}/reviews`,
      providesTags: ['Review'],
    }),

    createProduct: builder.mutation({
      query: (productData) => ({
        url: PRODUCTS_URL,
        method: 'POST',
        body: productData,
      }),
      invalidatesTags: ['Product'],
    }),

    updateProduct: builder.mutation({
      query: ({ productId, ...productData }) => ({
        url: `${PRODUCTS_URL}/${productId}`,
        method: 'PUT',
        body: productData,
      }),
      invalidatesTags: (result, error, { productId }) => [
        { type: 'Product', id: productId },
        'Product',
      ],
    }),

    deleteProduct: builder.mutation({
      query: (productId) => ({
        url: `${PRODUCTS_URL}/${productId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Product'],
    }),
  }),
});

// Export the hooks that RTK Query automatically generates
export const {
  useGetProductsQuery,
  useGetTrendingProductsQuery,
  useGetFeaturedProductsQuery,
  useGetProductsDetailsQuery,
  useGetProductReviewsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} = productsApiSlice;
