import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../services/api';

export const fetchInteractions = createAsyncThunk(
  'interactions/fetchInteractions',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await api.get('/api/interactions', { params });
      return response.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.detail || 'Failed to fetch interactions');
    }
  }
);

const interactionSlice = createSlice({
  name: 'interactions',
  initialState: {
    list: [],
    loading: false,
    error: null,
  },
  reducers: {
    setInteractions(state, action) {
      state.list = action.payload;
    },
    addInteractionToList(state, action) {
      state.list.unshift(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInteractions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInteractions.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchInteractions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setInteractions, addInteractionToList } = interactionSlice.actions;
export default interactionSlice.reducer;
