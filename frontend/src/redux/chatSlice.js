import { createSlice } from '@reduxjs/toolkit';

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [
      { role: 'assistant', text: "Hello! Paste or type details of your doctor visit, and I will extract the details, summarize the note, and pre-populate your CRM form." }
    ],
    extractedCard: null,
    loading: false,
    error: null,
  },
  reducers: {
    addMessage(state, action) {
      state.messages.push(action.payload);
    },
    setExtractedCard(state, action) {
      state.extractedCard = action.payload;
    },
    clearChat(state) {
      state.messages = [
        { role: 'assistant', text: "Hello! Paste or type details of your doctor visit, and I will extract the details, summarize the note, and pre-populate your CRM form." }
      ];
      state.extractedCard = null;
    },
    setChatLoading(state, action) {
      state.loading = action.payload;
    },
    setChatError(state, action) {
      state.error = action.payload;
    },
  },
});

export const { addMessage, setExtractedCard, clearChat, setChatLoading, setChatError } = chatSlice.actions;
export default chatSlice.reducer;
