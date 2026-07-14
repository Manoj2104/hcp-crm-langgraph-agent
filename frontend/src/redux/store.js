import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import themeReducer from './themeSlice';
import doctorReducer from './doctorSlice';
import interactionReducer from './interactionSlice';
import chatReducer from './chatSlice';
import notificationReducer from './notificationSlice';
import loadingReducer from './loadingSlice';
import errorReducer from './errorSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    theme: themeReducer,
    doctors: doctorReducer,
    interactions: interactionReducer,
    chat: chatReducer,
    notifications: notificationReducer,
    loading: loadingReducer,
    errors: errorReducer,
  },
});

export default store;
