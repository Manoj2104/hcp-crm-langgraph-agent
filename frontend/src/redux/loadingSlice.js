import { createSlice } from '@reduxjs/toolkit';

const loadingSlice = createSlice({
  name: 'loading',
  initialState: {
    globalLoading: false,
    actionLoading: {},
  },
  reducers: {
    setGlobalLoading(state, action) {
      state.globalLoading = action.payload;
    },
    setActionLoading(state, action) {
      const { actionName, isLoading } = action.payload;
      state.actionLoading[actionName] = isLoading;
    },
  },
});

export const { setGlobalLoading, setActionLoading } = loadingSlice.actions;
export default loadingSlice.reducer;
