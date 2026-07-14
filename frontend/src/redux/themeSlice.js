import { createSlice } from '@reduxjs/toolkit';

const getInitialTheme = () => {
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme) {
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      return 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      return 'light';
    }
  }
  
  // Default to dark mode for rich aesthetics
  document.documentElement.classList.add('dark');
  localStorage.setItem('theme', 'dark');
  return 'dark';
};

const themeSlice = createSlice({
  name: 'theme',
  initialState: {
    mode: getInitialTheme(),
  },
  reducers: {
    toggleTheme(state) {
      if (state.mode === 'light') {
        state.mode = 'dark';
        document.documentElement.classList.add('dark');
        localStorage.setItem('theme', 'dark');
      } else {
        state.mode = 'light';
        document.documentElement.classList.remove('dark');
        localStorage.setItem('theme', 'light');
      }
    },
  },
});

export const { toggleTheme } = themeSlice.actions;
export default themeSlice.reducer;
