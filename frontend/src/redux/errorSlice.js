import { createSlice } from '@reduxjs/toolkit';

const errorSlice = createSlice({
  name: 'errors',
  initialState: {
    lastError: null,
    apiErrors: {},
  },
  reducers: {
    setLastError(state, action) {
      state.lastError = action.payload;
    },
    clearLastError(state) {
      state.lastError = null;
    },
    setApiError(state, action) {
      const { field, errorMsg } = action.payload;
      state.apiErrors[field] = errorMsg;
    },
    clearApiErrors(state) {
      state.apiErrors = {};
    },
  },
});

export const { setLastError, clearLastError, setApiError, clearApiErrors } = errorSlice.actions;
export default errorSlice.reducer;
