/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Bell, LogOut, ShieldAlert, Sparkles, User as UserIcon, Check, CheckCircle2 } from 'lucide-react';
import { User, Notification } from './types';
import LandingPage from './components/LandingPage';
import AuthPage from './components/AuthPage';

// Import dashboards
import SuperAdminDashboard from './components/Dashboards/SuperAdminDashboard';
import BankAdminDashboard from './components/Dashboards/BankAdminDashboard';
import DistrictManagerDashboard from './components/Dashboards/DistrictManagerDashboard';
import BranchManagerDashboard from './components/Dashboards/BranchManagerDashboard';
import StaffDashboard from './components/Dashboards/StaffDashboard';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('matrix_auth_token'));
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<'landing' | 'login' | 'dashboard'>('landing');
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [loading, setLoading] = useState(true);

  // Authenticate / fetch profile
  const fetchProfile = async (authToken: string) => {
    try {
      const res = await fetch('/api/auth/profile', {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      if (res.ok) {
        const profile = await res.json();
        setUser(profile);
        setCurrentView('dashboard');
        fetchNotifications(authToken);
      } else {
        // stale token
        handleLogout();
      }
    } catch (e) {
      console.error('Profile fetch failed:', e);
      handleLogout();
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async (authToken: string) => {
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (res.ok) {
        setNotifications(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  const markNotifRead = async (notifId: string) => {
    if (!token) return;
    try {
      await fetch(`/api/notifications/${notifId}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications(notifications.map(n => n.id === notifId ? { ...n, read: true } : n));
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile(token);
    } else {
      setLoading(false);
    }
  }, [token]);

  // Handle successful login
  const handleLoginSuccess = (session: { token: string; user: User }) => {
    localStorage.setItem('matrix_auth_token', session.token);
    setToken(session.token);
    setUser(session.user);
    setCurrentView('dashboard');
    fetchNotifications(session.token);
  };

  const handleLogout = () => {
    localStorage.removeItem('matrix_auth_token');
    setToken(null);
    setUser(null);
    setCurrentView('landing');
  };

  // Poll for notifications periodically
  useEffect(() => {
    if (token && currentView === 'dashboard') {
      const interval = setInterval(() => {
        fetchNotifications(token);
      }, 15000);
      return () => clearInterval(interval);
    }
  }, [token, currentView]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center gap-4">
        <div className="relative">
          <div className="h-16 w-16 border-4 border-yellow-500/25 border-t-yellow-500 rounded-full animate-spin"></div>
          <Sparkles className="h-6 w-6 text-yellow-500 absolute top-5 left-5 animate-pulse" />
        </div>
        <div className="font-mono text-xs text-slate-400 uppercase tracking-widest animate-pulse">
          Loading Banking Environment...
        </div>
      </div>
    );
  }

  // Render Public Landing
  if (currentView === 'landing' && !token) {
    return (
      <LandingPage
        onLoginClick={() => setCurrentView('login')}
      />
    );
  }

  // Render Login & Forced Change Workflows
  if (currentView === 'login' && !token) {
    return (
      <div className="min-h-screen bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <button
            onClick={() => setCurrentView('landing')}
            className="text-xs text-slate-400 hover:text-white transition-all cursor-pointer font-mono uppercase tracking-wider flex items-center gap-1.5"
          >
            ← Public Landing
          </button>
        </div>
        <AuthPage onLoginSuccess={handleLoginSuccess} />
      </div>
    );
  }

  // Render Core Workspace Layout for Authenticated users
  if (currentView === 'dashboard' && user && token) {
    const unreadNotifs = notifications.filter(n => !n.read);

    return (
      <div className="min-h-screen bg-slate-950 flex flex-col">
        {/* TOP COMPONENT HEADER */}
        <header className="bg-[#0F172A] border-b border-[#1E293B] sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              {/* Brand Logo */}
              <div className="flex items-center gap-3">
                <div className="bg-yellow-500 text-black p-1.5 rounded-lg font-extrabold text-xs tracking-wider font-mono">
                  M
                </div>
                <div>
                  <h1 className="text-sm font-black text-white tracking-wider font-mono uppercase">
                    Matrix Modern
                  </h1>
                  <span className="text-[10px] text-yellow-500 font-mono font-bold block -mt-1 tracking-widest">
                    BANKING KPI TRACKER
                  </span>
                </div>
              </div>

              {/* User Controls Panel */}
              <div className="flex items-center gap-4">
                {/* Notifications Bell */}
                <div className="relative">
                  <button
                    id="bell-icon"
                    onClick={() => setShowNotifMenu(!showNotifMenu)}
                    className="p-2 text-gray-300 hover:text-white hover:bg-[#1E293B] rounded-lg relative cursor-pointer transition-all"
                  >
                    <Bell className="h-5 w-5" />
                    {unreadNotifs.length > 0 && (
                      <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-yellow-500 rounded-full ring-2 ring-[#0F172A] animate-pulse" />
                    )}
                  </button>

                  {/* Dropdown Card */}
                  {showNotifMenu && (
                    <div className="absolute right-0 mt-2.5 w-80 bg-[#0F172A] border border-[#1E293B] rounded-xl shadow-2xl overflow-hidden z-50">
                      <div className="p-3 bg-[#0B0F19] border-b border-[#1E293B] flex items-center justify-between">
                        <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                          Live Alerts ({unreadNotifs.length})
                        </span>
                        {unreadNotifs.length > 0 && (
                          <span className="text-[9px] font-mono font-bold text-yellow-500 animate-pulse uppercase">
                            New Alert Received
                          </span>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto divide-y divide-[#1E293B]">
                        {notifications.map(n => (
                          <div
                            key={n.id}
                            className={`p-3.5 text-xs transition-all ${
                              n.read ? 'bg-[#0F172A]/50 opacity-60' : 'bg-[#0B0F19]/60 hover:bg-[#0B0F19]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-gray-200 font-medium leading-normal">{n.message}</p>
                              {!n.read && (
                                <button
                                  onClick={() => markNotifRead(n.id)}
                                  className="text-yellow-500 hover:text-yellow-400 p-0.5 rounded cursor-pointer"
                                  title="Mark Read"
                                >
                                  <Check className="h-3.5 w-3.5 font-black" />
                                </button>
                              )}
                            </div>
                            <span className="text-[9px] text-gray-400 font-mono mt-1 block">
                              {new Date(n.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                        ))}
                        {notifications.length === 0 && (
                          <div className="p-6 text-center text-gray-400 text-xs">
                            No alerts received in this session.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Vertical Separator */}
                <span className="h-5 w-px bg-[#1E293B]" />

                {/* Profile Widget */}
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block">
                    <div className="text-xs font-bold text-white">{user.name}</div>
                    <div className="text-[10px] text-yellow-500 font-mono font-bold tracking-wider -mt-0.5">
                      {user.role}
                    </div>
                  </div>
                  <div className="bg-[#1E293B] h-9 w-9 rounded-full flex items-center justify-center text-yellow-500 border border-[#334155] font-mono text-sm font-extrabold uppercase">
                    {user.name.charAt(0)}
                  </div>
                </div>

                {/* Log Out */}
                <button
                  id="logout-action-btn"
                  onClick={handleLogout}
                  className="p-2 text-gray-300 hover:text-red-400 hover:bg-red-500/10 rounded-lg cursor-pointer transition-all"
                  title="Log Out Session"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* WORKSPACE AREA */}
        <main className="flex-grow">
          {/* Core Route Selector */}
          {user.role === 'Super Admin' && (
            <SuperAdminDashboard token={token} user={user} />
          )}

          {user.role === 'Bank Admin' && (
            <BankAdminDashboard token={token} user={user} />
          )}

          {user.role === 'District Manager' && (
            <DistrictManagerDashboard token={token} user={user} />
          )}

          {user.role === 'Branch Manager' && (
            <BranchManagerDashboard token={token} user={user} />
          )}

          {['CSM', 'CRM', 'CRO', 'CSO', 'Controller', 'Cashier', 'Messenger'].includes(user.role) && (
            <StaffDashboard token={token} user={user} />
          )}
        </main>

        {/* FOOTER */}
        <footer className="bg-slate-950 border-t border-slate-900/60 py-6 text-center text-[10px] text-slate-500 font-mono">
          <div>© 2026 Matrix Modern Banking KPI Tracker. All rights reserved. Secured Tenant Isolation Active.</div>
          <div className="mt-1.5 text-yellow-500 font-semibold">Developed by Yeabsra Teffera (0924396566)</div>
        </footer>
      </div>
    );
  }

  return null;
}

