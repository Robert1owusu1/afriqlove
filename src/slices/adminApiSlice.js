import { apiSlice } from './apslice';

const ADMIN_URL = '/api/admin';

export const adminApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getSetup: builder.query({ query: () => `${ADMIN_URL}/setup`, providesTags: ['Settings', 'Product'] }),
    // what: photos or email
    testSetup: builder.mutation({ query: (what) => ({ url: `${ADMIN_URL}/setup/${what}`, method: 'POST' }) }),
    getDiscounts: builder.query({ query: () => `${ADMIN_URL}/discounts`, providesTags: ['Discount'] }),
    createDiscount: builder.mutation({ query: (body) => ({ url: `${ADMIN_URL}/discounts`, method: 'POST', body }), invalidatesTags: ['Discount'] }),
    switchDiscount: builder.mutation({ query: ({ id, active }) => ({ url: `${ADMIN_URL}/discounts/${id}`, method: 'PUT', body: { active } }), invalidatesTags: ['Discount'] }),
    getReviews: builder.query({ query: () => `${ADMIN_URL}/reviews`, providesTags: ['Review'] }),
    updateReview: builder.mutation({ query: ({ id, status }) => ({ url: `${ADMIN_URL}/reviews/${id}`, method: 'PUT', body: { status } }), invalidatesTags: ['Review', 'Product'] }),
    getVisits: builder.query({ query: (days) => `${ADMIN_URL}/visits?days=${days}`, keepUnusedDataFor: 5 }),
    getProblems: builder.query({ query: () => `${ADMIN_URL}/problems`, providesTags: ['Problem'], keepUnusedDataFor: 5 }),
    clearProblems: builder.mutation({ query: () => ({ url: `${ADMIN_URL}/problems`, method: 'DELETE' }), invalidatesTags: ['Problem'] }),
  }),
});

export const {
  useGetSetupQuery, useTestSetupMutation,
  useGetDiscountsQuery, useCreateDiscountMutation, useSwitchDiscountMutation, useGetReviewsQuery, useUpdateReviewMutation,
  useGetVisitsQuery, useGetProblemsQuery, useClearProblemsMutation,
} = adminApiSlice;
