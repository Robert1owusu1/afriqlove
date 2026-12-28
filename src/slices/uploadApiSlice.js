import { apiSlice } from './apslice.js';

export const uploadApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // Upload product image
    uploadImage: builder.mutation({
      query: (formData) => ({
        url: '/api/upload',
        method: 'POST',
        body: formData,
      }),
    }),
    
  }),
});

export const { 
  useUploadImageMutation, 
} = uploadApiSlice;
