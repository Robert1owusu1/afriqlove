import { PAYMENTS_URL } from '../constant';
import { apiSlice } from './apslice';

export const paymentsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    initializePayment: builder.mutation({
      query: (body) => ({ url: `${PAYMENTS_URL}/initialize`, method: 'POST', body }),
    }),
    verifyPayment: builder.mutation({
      query: (reference) => ({ url: `${PAYMENTS_URL}/verify`, method: 'POST', body: { reference } }),
    }),
  }),
});

export const { useInitializePaymentMutation, useVerifyPaymentMutation } = paymentsApiSlice;
