import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from './slices/apslice';
import authSliceReducer, { logout, setCredentials } from './slices/authSlice';
import { usersApiSlice } from './slices/usersApiSlice';
import { startCounting } from './visits';

const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
    auth: authSliceReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(apiSlice.middleware),
  devTools: import.meta.env.DEV,
});

// Ask the server who is logged in. The page cannot read the cookie itself.
const profile = store.dispatch(usersApiSlice.endpoints.getProfile.initiate());
profile.unwrap()
  .then((user) => store.dispatch(setCredentials(user)))
  .catch(() => {
    if (!store.getState().auth.userInfo) store.dispatch(logout());
  })
  .finally(() => {
    profile.unsubscribe();
    startCounting(Boolean(store.getState().auth.userInfo?.isAdmin));
  });

export default store;
