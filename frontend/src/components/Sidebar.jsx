import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../redux/authSlice';
import { 
  Home,
  Database,
  Brain,
  ListTodo,
  Plus,
  Compass,
  LogOut
} from 'lucide-react';

const Sidebar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  // Keep ONLY the real pages for this project
  const dockItems = [
    { icon: Home, path: '/', label: 'Default Dashboard' },
    { icon: Database, path: '/doctors', label: 'HCP Directory' },
    { icon: Brain, path: '/log-interaction', label: 'Log Interaction' },
    { icon: ListTodo, path: '/tasks', label: 'Tasks & Projects' },
  ];

  const menuItems = [
    { name: 'Default Dashboard', path: '/' },
    { name: 'HCP Directory', path: '/doctors' },
    { name: 'Log Interaction', path: '/log-interaction' },
    { name: 'Tasks & Projects', path: '/tasks' },
  ];

  return (
    <div className="flex h-screen fixed left-0 top-0 z-20 select-none">
      {/* 1. Far Left Narrow Icon Dock */}
      <div className="w-[72px] bg-white dark:bg-slate-950 flex flex-col items-center py-6 justify-between border-r border-slate-100 dark:border-slate-800">
        <div className="flex flex-col items-center space-y-8 w-full">
          {/* Logo Brand Icon */}
          <div className="h-10 w-10 bg-[#5e5adb] text-white flex items-center justify-center rounded-xl shadow-md shadow-[#5e5adb]/20 cursor-pointer transform hover:scale-105 transition">
            <Compass className="h-5.5 w-5.5" />
          </div>

          {/* Dock Links */}
          <div className="flex flex-col items-center space-y-4 w-full px-2">
            {dockItems.map((item, idx) => (
              <NavLink
                key={idx}
                to={item.path}
                className={({ isActive }) => 
                  `p-3 rounded-2xl transition-all duration-155 group relative ${
                    isActive 
                      ? 'bg-[#f0effc] text-[#5e5adb]' 
                      : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-650'
                  }`
                }
                title={item.label}
              >
                <item.icon className="h-5.5 w-5.5" />
                <span className="absolute left-16 bg-slate-900 text-white text-xs px-2.5 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none z-30 shadow-md">
                  {item.label}
                </span>
              </NavLink>
            ))}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-col items-center space-y-4 w-full px-2">
          <button 
            onClick={handleLogout}
            className="p-3 text-slate-400 hover:text-rose-500 hover:bg-slate-50 rounded-xl transition"
            title="Log Out"
          >
            <LogOut className="h-5 w-5" />
          </button>
          
          <button className="p-2.5 bg-[#f0effc] text-[#5e5adb] rounded-full hover:bg-[#5e5adb] hover:text-white transition">
            <Plus className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* 2. Inner Navigation Menu */}
      <div className="w-[210px] bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 flex flex-col justify-between py-6 px-4">
        <div className="space-y-8">
          {/* Brand Header */}
          <div className="pl-2">
            <h1 className="font-extrabold text-[19px] text-[#1a183d] dark:text-slate-100 tracking-tight flex items-center space-x-2">
              <span>NexLink</span>
            </h1>
          </div>

          {/* Menu Sections */}
          <div className="space-y-4">
            <h4 className="text-[10px] font-extrabold text-[#5e5adb] uppercase tracking-widest pl-2 opacity-80">
              Dashboard
            </h4>
            
            <div className="space-y-1">
              {menuItems.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.path}
                  className={({ isActive }) => 
                    `flex items-center px-4 py-2.5 rounded-2xl text-[13px] transition-all duration-150 ${
                      isActive 
                        ? 'bg-[#f0effc] text-[#5e5adb] font-bold dark:bg-slate-800' 
                        : 'text-slate-550 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-850 dark:hover:text-slate-200'
                    }`
                  }
                >
                  {item.name}
                </NavLink>
              ))}
            </div>
          </div>
        </div>

        {/* Upgrade Card Promotion */}
        <div className="bg-[#f5f4ff] dark:bg-slate-800/50 p-4 rounded-3xl border border-slate-100 dark:border-slate-800 flex flex-col space-y-3 relative overflow-hidden">
          <div className="space-y-1">
            <h4 className="font-bold text-[12px] text-slate-800 dark:text-slate-200">Upgrade to Pro</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-normal">
              Get unlimited leads, advanced analytics, and 24/7 priority support.
            </p>
          </div>
          <button className="w-full py-2 bg-[#5e5adb] hover:bg-[#4e4ac7] text-white text-[11px] font-bold rounded-2xl shadow-md shadow-[#5e5adb]/10 transition active:translate-y-px">
            Upgrade Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
