import { createSlice } from '@reduxjs/toolkit';

const getInitialState = () => {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');
  const username = localStorage.getItem('username');
  const userId = localStorage.getItem('userId');
  const fullName = localStorage.getItem('fullName');
  const email = localStorage.getItem('email');
  
  return {
    token: token || null,
    role: role || null,
    username: username || null,
    userId: userId ? parseInt(userId, 10) : null,
    fullName: fullName || null,
    email: email || null,
    isAuthenticated: !!token,
    loading: false,
    error: null,
  };
};

const authSlice = createSlice({
  name: 'auth',
  initialState: getInitialState(),
  reducers: {
    loginStart(state) {
      state.loading = true;
      state.error = null;
    },
    loginSuccess(state, action) {
      state.loading = false;
      state.isAuthenticated = true;
      state.token = action.payload.access_token;
      state.role = action.payload.role;
      state.username = action.payload.username;
      state.userId = action.payload.userId;
      state.fullName = action.payload.full_name;
      state.email = action.payload.email;
      
      localStorage.setItem('token', action.payload.access_token);
      localStorage.setItem('role', action.payload.role);
      localStorage.setItem('username', action.payload.username);
      localStorage.setItem('userId', action.payload.userId.toString());
      if (action.payload.full_name) {
        localStorage.setItem('fullName', action.payload.full_name);
      }
      if (action.payload.email) {
        localStorage.setItem('email', action.payload.email);
      }
    },
    loginFailure(state, action) {
      state.loading = false;
      state.error = action.payload;
    },
    logout(state) {
      state.token = null;
      state.role = null;
      state.username = null;
      state.userId = null;
      state.fullName = null;
      state.email = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.error = null;
      
      localStorage.removeItem('token');
      localStorage.removeItem('role');
      localStorage.removeItem('username');
      localStorage.removeItem('userId');
      localStorage.removeItem('fullName');
      localStorage.removeItem('email');
    },
  },
});

export const { loginStart, loginSuccess, loginFailure, logout } = authSlice.actions;
export default authSlice.reducer;
