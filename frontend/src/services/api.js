import axios from 'axios';
import store from '../redux/store';
import { logout } from '../redux/authSlice';

// API instance
const api = axios.create({
  baseURL: '', // Proxied via Vite to http://localhost:8000
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically add authorization header
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and logout
      store.dispatch(logout());
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
