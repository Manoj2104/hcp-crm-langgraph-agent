import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { loginStart, loginSuccess, loginFailure } from '../redux/authSlice';
import axios from 'axios';
import { Sparkles, Eye, EyeOff, AlertCircle } from 'lucide-react';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, loading, error } = useSelector((state) => state.auth);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(loginStart());

    try {
      const response = await axios.post('/api/auth/login', {
        username: username.trim(),
        password: password.trim(),
      });

      dispatch(loginSuccess(response.data));
      navigate('/');
    } catch (err) {
      const errMsg = err.response?.data?.detail || 'Invalid username or password';
      dispatch(loginFailure(errMsg));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(94,90,219,0.08),rgba(255,255,255,0))] px-6 font-sans">
      <div className="w-full max-w-md bg-white border border-slate-100 rounded-[32px] p-8 shadow-[0_15px_50px_rgba(94,90,219,0.05)]">
        
        {/* Logo and Headings */}
        <div className="flex flex-col items-center mb-8">
          <div className="p-3 bg-[#5e5adb] rounded-2xl text-white mb-4 shadow-lg shadow-[#5e5adb]/20">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">Welcome Back</h2>
          <p className="text-xs text-slate-500 mt-1.5 text-center font-medium">
            Sign in to access your AI-First CRM HCP Portal
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 flex items-start space-x-2 bg-rose-50 border border-rose-100 text-rose-750 p-4 rounded-2xl text-xs">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="text-left">
            <label className="block text-[10px] font-bold text-slate-450 uppercase tracking-wider mb-2">
              Username
            </label>
            <input
              type="text"
              required
              placeholder="e.g. rep"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3.5 bg-[#fcfcff] border border-slate-150 rounded-2xl focus:ring-2 focus:ring-[#5e5adb] focus:bg-white focus:border-transparent outline-none text-slate-800 text-xs transition"
            />
          </div>

          <div className="text-left">
            <label className="block text-[10px] font-bold text-slate-455 uppercase tracking-wider mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3.5 bg-[#fcfcff] border border-slate-150 rounded-2xl focus:ring-2 focus:ring-[#5e5adb] focus:bg-white focus:border-transparent outline-none text-slate-800 text-xs transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-3.5 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs py-1">
            <label className="flex items-center space-x-2.5 cursor-pointer select-none text-slate-655 font-medium">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 bg-white text-[#5e5adb] focus:ring-0 focus:ring-offset-0 w-4.5 h-4.5"
              />
              <span>Remember me</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#5e5adb] hover:bg-[#4a46c5] text-white font-semibold rounded-2xl transition shadow-lg shadow-[#5e5adb]/20 active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed text-xs"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-8 text-center text-[10.5px] text-slate-400 border-t border-slate-100 pt-4">
          <p>Demo credentials: Username: <strong className="text-[#5e5adb]">rep</strong> | Password: <strong className="text-[#5e5adb]">password123</strong></p>
        </div>
      </div>
    </div>
  );
};

export default Login;
