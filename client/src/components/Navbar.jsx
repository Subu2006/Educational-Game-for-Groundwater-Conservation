// client/src/components/Navbar.jsx
import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Droplets,
  Layers,
  Award,
  HelpCircle,
  Users,
  Bot,
  Calculator,
  User,
  LogOut,
  BookOpen,
  Shield,
  Sparkles,
  FlaskConical,
  Menu,
  X,
  Bell,
  Compass
} from 'lucide-react';

export default function Navbar({ onOpenAuth, onOpenSyllabus }) {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    if (isAuthenticated) {
      api.get('/learning/notifications').then((r) => setNotifications(r.notifications || [])).catch(() => {});
    } else {
      setNotifications([]);
    }
  }, [isAuthenticated, location.pathname]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleOpenNotifs = async () => {
    setNotifOpen(!notifOpen);
    if (!notifOpen && unreadCount > 0) {
      await api.patch('/learning/notifications/read', {}).catch(() => {});
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    }
  };

  const navItems = [
    { to: '/sanctuary', label: 'Living Oasis', icon: Sparkles, color: 'text-amber-300' },
    { to: '/simulator', label: 'Simulator', icon: Layers, color: 'text-teal-400' },
    { to: '/drop-by-drop', label: 'Drop-by-Drop', icon: Droplets, color: 'text-sky-400' },
    { to: '/missions', label: 'World Map', icon: Shield, color: 'text-cyan-400' },
    { to: '/hydro-lab', label: 'Hydro-Lab', icon: FlaskConical, color: 'text-blue-400' },
    { to: '/village-3d', label: '3D Village', icon: Compass, color: 'text-cyan-300' },
    { to: '/quizzes', label: 'Quizzes', icon: HelpCircle, color: 'text-amber-400' },
    { to: '/classroom', label: 'Live Basin', icon: Users, color: 'text-indigo-400' },
    { to: '/ai-advisor', label: 'Neer AI', icon: Bot, color: 'text-emerald-400' },
    { to: '/water-audit', label: 'RWH Audit', icon: Calculator, color: 'text-cyan-300' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-400 p-0.5 shadow-lg shadow-teal-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Droplets className="w-5 h-5 text-teal-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base tracking-tight text-white">Aqua<span className="text-teal-400">Quest</span></span>
              <span className="text-[9px] font-semibold bg-teal-500/10 text-teal-300 border border-teal-500/30 px-1.5 py-0.5 rounded uppercase">INT222</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-none hidden sm:block">Hidden Aquifer Platform</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                  isActive(item.to)
                    ? 'bg-teal-500/15 text-teal-300 border border-teal-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${item.color}`} />
                {item.label}
              </Link>
            );
          })}

          {(user?.role === 'TEACHER' || user?.role === 'ADMIN') && (
            <Link
              to="/teacher"
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                isActive('/teacher') ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30' : 'text-purple-300 hover:bg-purple-900/30'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-purple-400" /> Teacher
            </Link>
          )}

          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                isActive('/admin') ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30' : 'text-cyan-300 hover:bg-cyan-900/30'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-cyan-400" /> Admin
            </Link>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenSyllabus}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 text-teal-300 border border-teal-500/30"
          >
            <BookOpen className="w-3.5 h-3.5 text-teal-400" />
            <span className="hidden xl:inline">Syllabus</span>
          </button>

          {isAuthenticated && (
            <div className="relative">
              <button
                onClick={handleOpenNotifs}
                className="relative p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl p-3 z-50 space-y-2 text-xs">
                  <div className="font-bold text-white border-b border-slate-800 pb-1.5">Notifications</div>
                  {notifications.length === 0 ? (
                    <p className="text-slate-500 py-2">No notifications yet.</p>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                        <div className="font-semibold text-teal-300">{n.title}</div>
                        <div className="text-slate-400 mt-0.5">{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {isAuthenticated ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium"
              >
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-cyan-600 to-teal-500 flex items-center justify-center text-white font-bold">
                  {user?.fullName?.charAt(0) || 'U'}
                </div>
                <span className="hidden sm:inline text-slate-200">{user?.fullName?.split(' ')[0]}</span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl py-1.5 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-slate-800">
                    <p className="font-semibold text-white">{user?.fullName}</p>
                    <p className="text-slate-400">{user?.email}</p>
                    <span className="inline-block mt-1 text-[10px] font-semibold bg-teal-500/10 text-teal-400 border border-teal-500/30 px-1.5 rounded uppercase">
                      {user?.role}
                    </span>
                  </div>
                  <Link to="/dashboard" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-800 text-slate-300 hover:text-white">
                    <User className="w-4 h-4 text-teal-400" /> Student Cockpit
                  </Link>
                  {(user?.role === 'TEACHER' || user?.role === 'ADMIN') && (
                    <Link to="/teacher" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-800 text-purple-300">
                      <Award className="w-4 h-4 text-purple-400" /> Teacher Center
                    </Link>
                  )}
                  {user?.role === 'ADMIN' && (
                    <Link to="/admin" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-800 text-cyan-300">
                      <Shield className="w-4 h-4 text-cyan-400" /> Admin Console
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout();
                    }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 text-rose-400 hover:bg-rose-500/10 border-t border-slate-800 mt-1"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-teal-500 to-cyan-500 text-slate-950"
            >
              <Sparkles className="w-3.5 h-3.5" /> Sign In
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-slate-950 px-4 py-3 grid grid-cols-2 gap-2 text-xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold flex items-center gap-2"
              >
                <Icon className={`w-4 h-4 ${item.color}`} />
                {item.label}
              </Link>
            );
          })}
          {isAuthenticated && (
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-teal-300 font-semibold flex items-center gap-2"
            >
              <User className="w-4 h-4 text-teal-400" />
              Dashboard
            </Link>
          )}
          {(user?.role === 'TEACHER' || user?.role === 'ADMIN') && (
            <Link
              to="/teacher"
              onClick={() => setMobileOpen(false)}
              className="p-2.5 rounded-xl bg-slate-900 border border-purple-500/30 text-purple-300 font-semibold flex items-center gap-2"
            >
              <Award className="w-4 h-4 text-purple-400" />
              Teacher Center
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="p-2.5 rounded-xl bg-slate-900 border border-cyan-500/30 text-cyan-300 font-semibold flex items-center gap-2"
            >
              <Shield className="w-4 h-4 text-cyan-400" />
              Admin Console
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
