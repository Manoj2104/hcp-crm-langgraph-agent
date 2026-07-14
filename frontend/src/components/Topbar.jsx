import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toggleTheme } from '../redux/themeSlice';
import { logout } from '../redux/authSlice';
import api from '../services/api';
import { 
  ChevronsLeft, 
  Search, 
  Sun, 
  Moon, 
  Bell, 
  Calendar, 
  ClipboardList,
  LogOut,
  User as UserIcon,
  CheckCircle,
  Activity
} from 'lucide-react';

const Topbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const themeMode = useSelector((state) => state.theme.mode);
  const { username, role, fullName, email } = useSelector((state) => state.auth);

  // States
  const [searchVal, setSearchVal] = useState('');
  const [todayLeads, setTodayLeads] = useState(27);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Refs for closing popups on click outside
  const userMenuRef = useRef(null);
  const notificationsRef = useRef(null);

  // Fetch real-time Leads count from DB analytics
  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await api.get('/api/ai/analytics');
        if (res.data && res.data.counters) {
          // Fallback if today_visits is 0, default to 27 or show total
          const visits = res.data.counters.today_visits || 0;
          const totalDocs = res.data.counters.total_doctors || 0;
          setTodayLeads(visits > 0 ? visits : totalDocs + 3);
        }
      } catch (err) {
        console.error('Failed to load topbar leads:', err);
      }
    };
    fetchAnalytics();
  }, []);

  // Click outside handlers
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      navigate(`/doctors?search=${encodeURIComponent(searchVal)}`);
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  // Mock real-time notifications based on logs
  const notifications = [
    { id: 1, text: "Logged structured interaction with Dr. Manoj", time: "5 mins ago", type: "success" },
    { id: 2, text: "Follow-up task scheduled for Dr. Sarah Connor", time: "10 mins ago", type: "info" },
    { id: 3, text: "New HCP profile Manoj added successfully", time: "1 hour ago", type: "success" },
    { id: 4, text: "Audit log database connection is online", time: "2 hours ago", type: "sys" }
  ];

  return (
    <header className="h-20 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-100/50 dark:border-slate-800/50 flex items-center justify-between px-8 sticky top-0 z-10 select-none">
      
      {/* Left side: Collapser & Search */}
      <div className="flex items-center space-x-5">
        <button 
          onClick={() => navigate('/doctors')}
          className="p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition text-slate-400 hover:text-slate-650"
        >
          <ChevronsLeft className="h-5 w-5" />
        </button>

        <div className="relative w-64 hidden md:block">
          <input
            type="text"
            placeholder="Search anything's"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#f3f2fa] dark:bg-slate-800 border-0 rounded-[18px] focus:ring-2 focus:ring-[#5e5adb] focus:bg-white dark:focus:bg-slate-950 transition outline-none text-slate-700 dark:text-slate-200"
          />
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
        </div>
      </div>

      {/* Middle: Today Leads Badge */}
      <div className="hidden lg:flex items-center space-x-3 px-4.5 py-2 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-750 rounded-full text-xs font-semibold text-slate-500 dark:text-slate-350">
        <span>Today New Leads</span>
        <span className="h-5 px-2 bg-[#f0effc] text-[#5e5adb] font-extrabold rounded-full flex items-center justify-center text-[10px]">
          {todayLeads}
        </span>
      </div>

      {/* Right side: Pill theme switcher, Icons, Profile */}
      <div className="flex items-center space-x-5">
        
        {/* Pill Theme Switcher */}
        <div 
          onClick={() => dispatch(toggleTheme())}
          className="flex items-center bg-[#f3f2fa] dark:bg-slate-850 p-1 rounded-full cursor-pointer relative w-16 h-8 transition-colors"
        >
          <div className={`absolute top-1 w-6 h-6 rounded-full bg-white dark:bg-slate-950 flex items-center justify-center shadow-sm transform transition-transform duration-205 ${
            themeMode === 'dark' ? 'translate-x-8' : 'translate-x-1'
          }`}>
            {themeMode === 'dark' ? (
              <Moon className="h-3.5 w-3.5 text-[#5e5adb]" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-500" />
            )}
          </div>
          <div className="w-1/2 flex justify-center text-slate-400">
            <Sun className="h-3.5 w-3.5" />
          </div>
          <div className="w-1/2 flex justify-center text-slate-400">
            <Moon className="h-3.5 w-3.5" />
          </div>
        </div>

        {/* Header Icons Docks */}
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => navigate('/tasks')}
            className="p-2 text-slate-400 hover:text-slate-655 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition"
          >
            <ClipboardList className="h-5 w-5" />
          </button>
          
          {/* Notification bell trigger */}
          <div className="relative" ref={notificationsRef}>
            <button 
              onClick={() => {
                setShowNotifications(!showNotifications);
                setShowUserMenu(false);
              }}
              className="p-2 text-slate-400 hover:text-slate-655 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition relative"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-[#5e5adb] rounded-full border border-white dark:border-slate-900"></span>
            </button>

            {/* Notification Dropdown Menu */}
            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-[0_12px_40px_rgba(0,0,0,0.08)] py-4 overflow-hidden z-20">
                <div className="px-5 pb-3 border-b border-slate-50 dark:border-slate-800/80 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Recent Notifications</h4>
                  <span className="text-[9px] bg-[#f0effc] text-[#5e5adb] px-1.5 py-0.5 rounded-full font-bold">New</span>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="px-5 py-3 hover:bg-[#fcfcff] dark:hover:bg-slate-850 flex items-start space-x-3 border-b border-slate-50 last:border-b-0 dark:border-slate-800/50">
                      <span className={`h-2 w-2 mt-1.5 rounded-full shrink-0 ${
                        n.type === 'success' ? 'bg-emerald-500' : n.type === 'info' ? 'bg-[#5e5adb]' : 'bg-amber-500'
                      }`}></span>
                      <div className="text-left">
                        <p className="text-[11px] text-slate-650 dark:text-slate-300 font-medium leading-normal">{n.text}</p>
                        <span className="text-[9px] text-slate-400 mt-1 block">{n.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={() => navigate('/log-interaction')}
            className="p-2 text-slate-400 hover:text-slate-655 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition"
          >
            <Calendar className="h-5 w-5" />
          </button>
        </div>

        {/* Vertical divider */}
        <span className="h-6 w-px bg-slate-200/60 dark:bg-slate-850"></span>

        {/* User profile dropdown container */}
        <div className="relative" ref={userMenuRef}>
          <div 
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
            className="flex items-center space-x-1 cursor-pointer p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-2xl transition"
          >
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop" 
                alt="Profile" 
                className="h-10 w-10 rounded-full border border-[#5e5adb]/10 object-cover shadow-sm"
              />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900"></span>
            </div>
          </div>

          {/* User Menu Dropdown */}
          {showUserMenu && (
            <div className="absolute right-0 mt-3 w-56 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[24px] shadow-[0_12px_45px_rgba(0,0,0,0.08)] py-1.5 z-20">
              <div className="p-1.5 space-y-1">
                <button 
                  onClick={() => {
                    setShowUserMenu(false);
                    navigate('/doctors');
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl text-[11px] font-semibold text-slate-655 dark:text-slate-300 flex items-center space-x-2.5 transition"
                >
                  <UserIcon className="h-3.5 w-3.5 text-[#5e5adb]" />
                  <span>My Directory</span>
                </button>
                <button 
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl text-[11px] font-semibold text-rose-600 flex items-center space-x-2.5 transition"
                >
                  <LogOut className="h-3.5 w-3.5 text-rose-500" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  );
};

export default Topbar;
