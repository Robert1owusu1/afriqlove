// slices/ordersApiSlice.js
import { ORDERS_URL } from "../constant";
import { apiSlice } from "./apslice";

// A guest proves with this token that the order is theirs.
export const guestHeaders = (token) => (token ? { 'x-order-token': token } : {});

export const ordersApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // ✅ Create new order
    createOrder: builder.mutation({
      query: (orderData) => ({
        url: ORDERS_URL,
        method: "POST",
        body: orderData,
      }),
      invalidatesTags: ["Order"],
    }),

    // ✅ Get all orders (Admin only) - with customer names included
    getAllOrders: builder.query({
      query: ({ page = 1, limit = 100, status, paymentStatus, search, sortBy, sortOrder } = {}) => {
        const params = new URLSearchParams();
        if (page) params.append('page', page);
        if (limit) params.append('limit', limit);
        if (status) params.append('status', status);
        if (paymentStatus) params.append('paymentStatus', paymentStatus);
        if (search) params.append('search', search);
        if (sortBy) params.append('sortBy', sortBy);
        if (sortOrder) params.append('sortOrder', sortOrder);
        
        return {
          url: `${ORDERS_URL}?${params.toString()}`,
          method: "GET",
        };
      },
      providesTags: ["Order"],
      keepUnusedDataFor: 5,
      // Transform response to ensure we have flat data structure
      transformResponse: (response) => {
        // If response has pagination structure
        if (response.orders && response.pagination) {
          return response.orders; // Return just the orders array
        }
        // If response is already an array
        return response;
      },
    }),

    // ✅ Get logged-in user's orders
    getMyOrders: builder.query({
      query: () => ({
        url: `${ORDERS_URL}/myorders`,
        method: "GET",
      }),
      providesTags: ["Order"],
      keepUnusedDataFor: 5,
    }),

    // ✅ Get order by ID - includes customer information
    getOrderById: builder.query({
      query: ({ orderId, token }) => ({ url: `${ORDERS_URL}/${orderId}`, headers: guestHeaders(token) }),
      providesTags: ["Order"],
    }),

    // ✅ Update order status/details
    updateOrder: builder.mutation({
      query: ({ orderId, ...updateData }) => ({
        url: `${ORDERS_URL}/${orderId}`,
        method: "PUT",
        body: updateData,
      }),
      invalidatesTags: (result, error, { orderId }) => [
        { type: "Order", id: orderId },
        "Order",
      ],
    }),

    // Prices for a cart, worked out by the server
    getQuote: builder.query({
      query: ({ items, region, code }) => ({
        url: `${ORDERS_URL}/quote`, method: "POST",
        body: { items, ...(region && { region }), ...(code && { discountCode: code }) },
      }),
      keepUnusedDataFor: 0,
    }),

    // Opens a guest order again: { orderNumber, email } gives { id, token }
    findOrder: builder.mutation({
      query: (body) => ({ url: `${ORDERS_URL}/find`, method: "POST", body }),
    }),

    reviewItem: builder.mutation({
      query: ({ orderId, token, ...body }) => ({ url: `${ORDERS_URL}/${orderId}/reviews`, method: "POST", headers: guestHeaders(token), body }),
      invalidatesTags: ["Order"],
    }),
  }),
});

export const {
  useCreateOrderMutation,
  useGetAllOrdersQuery,
  useGetMyOrdersQuery,
  useGetOrderByIdQuery,
  useLazyGetOrderByIdQuery,
  useFindOrderMutation,
  useReviewItemMutation,
  useUpdateOrderMutation,
  useGetQuoteQuery,
} = ordersApiSlice;
