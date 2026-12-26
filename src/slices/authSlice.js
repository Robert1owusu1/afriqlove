import { createSlice } from "@reduxjs/toolkit";

// Earlier versions saved the login token and user details here.
localStorage.removeItem('userInfo');

const authSlice = createSlice({
  name: 'auth',
  // Kept in memory only. The login itself is an httpOnly cookie that scripts cannot read.
  // checked becomes true once the server has said whether this browser is logged in.
  initialState: { userInfo: null, checked: false },
  reducers: {
    setCredentials: (state, action) => {
      state.userInfo = action.payload;
      state.checked = true;
    },
    logout: (state) => {
      state.userInfo = null;
      state.checked = true;
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;

export default authSlice.reducer;
