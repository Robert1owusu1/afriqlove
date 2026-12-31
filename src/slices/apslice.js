import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { Base_URL } from '../constant';
import { logout } from './authSlice';

const rawBaseQuery = fetchBaseQuery({ baseUrl: Base_URL, credentials: 'same-origin' });

const baseQuery = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);
  // The session ended or was revoked, so stop showing the user as logged in.
  if (result.error?.status === 401 && api.getState().auth.userInfo) api.dispatch(logout());
  return result;
};

export const apiSlice = createApi({
  baseQuery,
  tagTypes: ['Product', 'Order', 'User', 'Settings', 'Upload', 'Review', 'Discount', 'Problem'],
  endpoints: () => ({}),
});
