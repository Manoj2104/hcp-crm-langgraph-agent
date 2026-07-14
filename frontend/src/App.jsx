import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

// Layout Components
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import ProtectedRoute from './components/ProtectedRoute';

// Page Components
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import HCPModule from './pages/HCPModule';
import LogInteraction from './pages/LogInteraction';
import Tasks from './pages/Tasks';

const App = () => {
  const { isAuthenticated } = useSelector((state) => state.auth);
  const location = useLocation();

  // Helper to determine Topbar titles dynamically
  const getHeaderTitle = () => {
    switch (location.pathname) {
      case '/': return 'Dashboard Overview';
      case '/doctors': return 'Healthcare Professional (HCP) Directory';
      case '/log-interaction': return 'Log Call / Meeting Interaction';
      case '/tasks': return 'Tasks & Action Items';
      default: return 'Antigravity CRM';
    }
  };

  return (
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<Login />} />

      {/* Protected Routes Layout */}
      <Route element={<ProtectedRoute />}>
        <Route
          path="/*"
          element={
            <div className="flex bg-slate-50 dark:bg-slate-950 min-h-screen text-slate-800 dark:text-slate-100 transition-colors duration-200">
              {/* Fixed Sidebar */}
              <Sidebar />

              {/* Main Content Area */}
              <div className="flex-1 flex flex-col pl-[282px] min-w-0">
                {/* Sticky Header Topbar */}


                <Topbar title={getHeaderTitle()} />

                {/* Sub-view Scroll panel */}
                <main className="flex-1 overflow-y-auto">
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/doctors" element={<HCPModule />} />
                    <Route path="/log-interaction" element={<LogInteraction />} />
                    <Route path="/tasks" element={<Tasks />} />
                    {/* Fallback redirect */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </main>
              </div>
            </div>
          }
        />
      </Route>

      {/* Wildcard Fallback */}
      <Route path="*" element={<Navigate to={isAuthenticated ? "/" : "/login"} replace />} />
    </Routes>
  );
};

export default App;
