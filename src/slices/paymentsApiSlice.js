import { PAYMENTS_URL } from '../constant';
import { apiSlice } from './apslice';
import { guestHeaders } from './ordersApiSlice';

export const paymentsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    initializePayment: builder.mutation({
      query: ({ token, ...body }) => ({ url: `${PAYMENTS_URL}/initialize`, method: 'POST', headers: guestHeaders(token), body }),
    }),
    verifyPayment: builder.mutation({
      query: ({ reference, token }) => ({ url: `${PAYMENTS_URL}/verify`, method: 'POST', headers: guestHeaders(token), body: { reference } }),
    }),
  }),
});

export const { useInitializePaymentMutation, useVerifyPaymentMutation } = paymentsApiSlice;
