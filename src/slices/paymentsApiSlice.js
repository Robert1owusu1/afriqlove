import { PAYMENTS_URL } from '../constant';
import { apiSlice } from './apslice';

export const paymentsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    initializePayment: builder.mutation({
      query: (orderId) => ({ url: `${PAYMENTS_URL}/initialize`, method: 'POST', body: { orderId } }),
    }),
    verifyPayment: builder.mutation({
      query: (reference) => ({ url: `${PAYMENTS_URL}/verify`, method: 'POST', body: { reference } }),
    }),
  }),
});

export const { useInitializePaymentMutation, useVerifyPaymentMutation } = paymentsApiSlice;
