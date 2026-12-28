import { AUTH_URL, USERS_URL } from "../constant";
import { apiSlice } from "./apslice";

export const usersApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Login
    login: builder.mutation({
      query: (data) => ({
        url: `${USERS_URL}/auth`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),

    // Which social logins the shop has switched on: { google, facebook }
    getProviders: builder.query({ query: () => `${AUTH_URL}/providers` }),

    forgotPassword: builder.mutation({
      query: (email) => ({ url: `${USERS_URL}/forgot-password`, method: "POST", body: { email } }),
    }),
    checkResetLink: builder.query({
      query: (token) => `${USERS_URL}/reset-password/${encodeURIComponent(token)}`,
      keepUnusedDataFor: 0,
    }),
    resetPassword: builder.mutation({
      query: ({ token, ...body }) => ({ url: `${USERS_URL}/reset-password/${encodeURIComponent(token)}`, method: "POST", body }),
    }),

    // Register
    register: builder.mutation({
      query: (data) => ({
        url: `${USERS_URL}`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),

    // Logout
    logout: builder.mutation({
      query: () => ({
        url: `${USERS_URL}/logout`,
        method: "POST",
      }),
      invalidatesTags: ["User"],
    }),

    // Verify Email
    verifyEmail: builder.mutation({
      query: (data) => ({
        url: `${USERS_URL}/verify-email`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),

    // Resend OTP
    resendOTP: builder.mutation({
      query: () => ({
        url: `${USERS_URL}/resend-otp`,
        method: "POST",
      }),
    }),

    // Get Verification Status
    getVerificationStatus: builder.query({
      query: () => ({
        url: `${USERS_URL}/verification-status`,
        method: "GET",
      }),
      providesTags: ["User"],
    }),

    // Get user profile (authenticated user)
    getProfile: builder.query({
      query: () => ({
        url: `${USERS_URL}/profile`,
        method: "GET",
      }),
      providesTags: ["User"],
      keepUnusedDataFor: 5,
    }),

    // Update user profile (authenticated user)
    updateProfile: builder.mutation({
      query: (data) => ({
        url: `${USERS_URL}/profile`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["User"],
    }),

    changePassword: builder.mutation({
      query: (data) => ({ url: `${USERS_URL}/password`, method: "PUT", body: data }),
    }),

    changeEmail: builder.mutation({
      query: (data) => ({ url: `${USERS_URL}/email`, method: "PUT", body: data }),
    }),

    // Get all users (admin only)
    getUsers: builder.query({
      query: () => ({
        url: `${USERS_URL}?limit=500`,
        method: "GET",
      }),
      providesTags: ["User"],
      keepUnusedDataFor: 5,
    }),

    // Delete user (admin only)
    deleteUser: builder.mutation({
      query: (userId) => ({
        url: `${USERS_URL}/${userId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["User"],
    }),

    // Get user by ID (admin only)
    getUserById: builder.query({
      query: (userId) => ({
        url: `${USERS_URL}/${userId}`,
        method: "GET",
      }),
      providesTags: (result, error, userId) => [{ type: "User", id: userId }],
    }),

    // Update user by ID (admin only)
    updateUser: builder.mutation({
      query: ({ userId, ...data }) => ({
        url: `${USERS_URL}/${userId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: (result, error, { userId }) => [
        { type: "User", id: userId },
        "User",
      ],
    }),
  }),
});

export const {
  useLoginMutation,
  useGetProvidersQuery,
  useForgotPasswordMutation,
  useCheckResetLinkQuery,
  useResetPasswordMutation,
  useRegisterMutation,
  useLogoutMutation,
  useVerifyEmailMutation,
  useResendOTPMutation,
  useGetVerificationStatusQuery,
  useGetProfileQuery,
  useLazyGetProfileQuery,
  useChangePasswordMutation,
  useChangeEmailMutation,
  useUpdateProfileMutation,
  useGetUsersQuery,
  useDeleteUserMutation,
  useGetUserByIdQuery,
  useUpdateUserMutation,
} = usersApiSlice;
